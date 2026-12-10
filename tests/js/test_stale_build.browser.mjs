// 10.12.2026: «приложение периодически падает». Имена файлов данных зашиты в app.<hash>.js; publish.sh удаляет файлы старых
// сборок. Давно открытое мини-приложение или старый index.html из кэша просили удаленный файл (404) и застревали на ошибке.
// Проверяем в Chrome (Playwright), 390 px:
//  A. файл месяца 404, в version.json новая сборка → одна перезагрузка на ?kz=<новая>, дальше ошибка с «Повторить», без цикла;
//  B. файл месяца 404, сборка та же → без перезагрузки, ошибка с «Повторить»;
//  C. app.<hash>.js 404 (старый index.html вне Telegram) → одна перезагрузка на свежую сборку, без цикла;
//  D. Telegram (tgWebAppPlatform в hash), сборка новее → одна перезагрузка, hash сохранен.
// Без Playwright или Chrome — SKIP (при GD_REQUIRE_BROWSER=1 — падает). Запуск: node tests/js/test_stale_build.browser.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw = null;
for (const p of [ROOT, '/opt/node-tools/node_modules', process.env.PW_NODE_PATH].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [p] }));
    break;
  } catch {
    /* следующий путь */
  }
}
const which = (c) => {
  try {
    return execFileSync('sh', ['-c', 'command -v ' + c])
      .toString()
      .trim();
  } catch {
    return '';
  }
};
const CHROME =
  process.env.CHROME ||
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);
const skip = (why) => {
  if (process.env.GD_REQUIRE_BROWSER === '1' && process.env.GD_REQUIRE_WEBKIT === '1')
    throw new Error('stale_build: ' + why);
  console.log('SKIP test_stale_build.browser: ' + why);
  process.exit(0);
};
if (!pw) skip('нет playwright');
if (!CHROME) skip('нет Chrome');

const SITE = await siteServer();
const browser = await pw.chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function run({ url, kzjs, version, fail = [], failJs = false }) {
  SITE.version = version;
  SITE.fail = fail;
  SITE.failJs = failJs;
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  if (kzjs)
    await ctx.addInitScript((js) => {
      window.__KZ_JS = js;
    }, kzjs);
  const page = await ctx.newPage();
  const navs = [];
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) navs.push(f.url());
  });
  await page.goto(SITE.BASE + url, { waitUntil: 'load' });
  await sleep(4000);
  const st = await page.evaluate(() => ({
    url: location.href,
    alert: [...document.querySelectorAll('[data-gd-load]')].map((e) => e.textContent).join(' | '),
    retry: [...document.querySelectorAll('button')].some((b) => /Повторить|Обновить страницу/.test(b.textContent)),
    kzr: sessionStorage.getItem('kz_r'),
  }));
  await ctx.close();
  return { navs, ...st };
}
try {
  // A
  let r = await run({
    url: '/?d=22.10.2026&v=136156',
    kzjs: 'app.aaaaaaaaaa.js',
    version: { js: 'app.bbbbbbbbbb.js' },
    fail: ['m-2026-10'],
  });
  assert.equal(r.navs.length, 2, 'A: ровно одна перезагрузка: ' + JSON.stringify(r.navs));
  assert.match(r.url, /[?&]kz=bbbbbbbbbb/, 'A: перезагрузка на свежую сборку');
  assert.match(r.url, /d=22\.10\.2026/, 'A: ссылка сохранена');
  assert.match(r.alert, /Не удалось загрузить данные/, 'A: после перезагрузки — ошибка, а не цикл');
  assert.ok(r.retry, 'A: кнопка «Повторить»');
  // B
  r = await run({
    url: '/?d=22.10.2026&v=136156',
    kzjs: 'app.aaaaaaaaaa.js',
    version: { js: 'app.aaaaaaaaaa.js' },
    fail: ['m-2026-10'],
  });
  assert.equal(r.navs.length, 1, 'B: без перезагрузки: ' + JSON.stringify(r.navs));
  assert.match(r.alert, /Не удалось загрузить данные/, 'B: ошибка месяца');
  // C
  r = await run({ url: '/?d=22.10.2026', version: { js: 'app.cccccccccc.js' }, failJs: true });
  assert.equal(r.navs.length, 2, 'C: ровно одна перезагрузка: ' + JSON.stringify(r.navs));
  assert.match(r.url, /[?&]kz=cccccccccc/, 'C: перезагрузка на свежую сборку');
  // D
  r = await run({
    url: '/#tgWebAppPlatform=ios&tgWebAppVersion=8.0&tgWebAppData=x',
    kzjs: 'app.aaaaaaaaaa.js',
    version: { js: 'app.dddddddddd.js' },
  });
  assert.equal(r.navs.length, 2, 'D: одна перезагрузка в Telegram: ' + JSON.stringify(r.navs));
  assert.match(r.url, /kz=dddddddddd.*#tgWebAppPlatform=ios/, 'D: hash initData сохранен');
  console.log(
    'OK test_stale_build.browser: 404 старой сборки → одна перезагрузка на свежую (данные, app.js, Telegram), без цикла',
  );
} finally {
  await browser.close();
  SITE.close();
}
