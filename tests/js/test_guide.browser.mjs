// 30.11.2026: справка («?» в шапке) идёт по заранее снятым кадрам телефона, а не по живой странице.
// Проверяется: меню из пяти маршрутов; «Вступают в силу» проходит все шаги, на каждом есть подсветка;
// «Пленарные заседания» доходит до кадра с «не рассм.»; после выхода справка закрыта, живая страница не менялась.
// Без Playwright/WebKit — SKIP (при GD_REQUIRE_WEBKIT=1 — падает; так в CI). Запуск: node tests/js/test_guide.browser.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw = null;
for (const p of [ROOT, '/opt/node-tools/node_modules', process.env.PW_NODE_PATH].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [p] }));
    break;
  } catch {}
}
const skip = (why) => {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit: ' + why);
  console.log('SKIP test_guide.browser: ' + why);
  process.exit(0);
};
if (!pw) skip('нет playwright');
let browser;
try {
  browser = await pw.webkit.launch();
} catch (e) {
  skip('WebKit не запускается (' + String(e.message).split('\n')[0] + ')');
}

const SITE = await siteServer();
const fails = [];
const chk = (c, m) => {
  if (!c) fails.push(m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (p, fn, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await p.evaluate(fn).catch(() => false)) return true;
    await sleep(80);
  }
  return false;
};
const hole = `(() => { const x = document.querySelector('[data-guide-hole]'); if (!x) return null; const r = x.getBoundingClientRect(); const s = getComputedStyle(x); return { w: r.width, h: r.height, op: s.opacity, dur: s.transitionDuration }; })()`;
// С меню подсветка появляется за 0,3 с. Заголовок шага уже виден, а opacity ещё 0 —
// на медленном CI проверка в тот же миг ловит начало перехода.
const spotlight = async (p) => {
  let s = null;
  const t0 = Date.now();
  while (Date.now() - t0 < 1000) {
    s = await p.evaluate(hole);
    if (s && Number(s.op) > 0.85 && s.w > 8 && s.h > 8) return s;
    await sleep(40);
  }
  return s;
};

try {
  const ctx = await browser.newContext({ ...pw.devices['iPhone 13'], locale: 'ru-RU', timezoneId: 'Europe/Moscow' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => {
    if (!/access control checks/.test(e.message)) errs.push(e.message);
  });
  await p.goto(SITE.BASE + '?tab=l', { waitUntil: 'load' });
  await until(p, () => document.querySelector('[data-guidebtn]'), 15000);
  await sleep(600);
  const before = await p.evaluate(() => (document.querySelector('[data-lq]') || { value: '' }).value);
  await p.locator('[data-guidebtn]').first().click();
  chk(await until(p, () => !!document.querySelector('[data-guide]')), 'панель не открылась');
  chk(
    await until(p, () => /Справка/.test((document.querySelector('[data-guide]') || {}).innerText || '')),
    'меню «Справка» не показано',
  );
  const routes = await p.evaluate(() =>
    [...document.querySelectorAll('[data-guide] [data-go]')].map((b) => b.getAttribute('data-go')),
  );
  chk(routes.join(',') === 'all,l,i,c,d', 'маршруты меню: ' + routes.join(','));
  const pic = await p.evaluate(async () => {
    const img = document.querySelector('[data-guide] img.gdh-frame.on');
    if (!img) return { err: 'нет кадра' };
    if (!img.complete)
      await new Promise((ok) => {
        img.onload = ok;
        img.onerror = ok;
      });
    const r = await fetch(img.src);
    return { ok: r.ok, type: r.headers.get('content-type'), w: img.naturalWidth, src: img.src };
  });
  chk(pic.ok && pic.w > 0, 'кадр законов не загрузился: ' + JSON.stringify(pic));
  chk(/help\/laws\.png/.test(pic.src || ''), 'первый кадр не laws.png: ' + pic.src);

  await p.locator('[data-guide] [data-go="l"]').click();
  const titles = ['Месяц', 'Закон', 'Карточка', 'Поиск', 'Фильтры', 'Мои интересы'];
  for (let k = 0; k < titles.length; k++) {
    const title = titles[k];
    chk(
      await p
        .waitForFunction((t) => ((document.querySelector('[data-guide] h3') || {}).textContent || '') === t, title, {
          timeout: 8000,
        })
        .then(() => true)
        .catch(() => false),
      `шаг ${k + 1}: нет заголовка «${title}»`,
    );
    const s = await spotlight(p);
    chk(s && Number(s.op) > 0.85 && s.w > 8 && s.h > 8, `шаг ${k + 1}: подсветки нет (${JSON.stringify(s)})`);
    if (k === 0 && s) chk(/0\.3s|300ms/.test(s.dur), `шаг 1: длительность перехода «${s && s.dur}», нужна 0,3 с`);
    await p.locator('[data-guide] [data-act="next"]').click();
  }
  chk(
    await until(p, () => /Раздел просмотрен/.test((document.querySelector('[data-guide]') || {}).innerText || '')),
    'после последнего шага нет экрана «Раздел просмотрен»',
  );

  await p.locator('[data-guide] [data-act="menu"]').click();
  chk(await until(p, () => !!document.querySelector('[data-guide-menu="1"]')), '«Все разделы» не вернуло меню');
  await p.locator('[data-guide] [data-go="i"]').click();
  chk(
    await until(p, () => ((document.querySelector('[data-guide] h3') || {}).textContent || '') === 'День'),
    'пленарные: нет шага «День»',
  );
  await p.locator('[data-guide] [data-act="next"]').click();
  await p.locator('[data-guide] [data-act="next"]').click();
  chk(
    await until(p, () => ((document.querySelector('[data-guide] h3') || {}).textContent || '') === 'Не рассмотрено'),
    'пленарные: нет шага «Не рассмотрено»',
  );
  const plen = await p.evaluate(() => {
    const img = document.querySelector('[data-guide] img.gdh-frame.on');
    return img ? img.src : '';
  });
  chk(/help\/plenary\.png/.test(plen), 'кадр «не рассм.» не plenary.png: ' + plen);

  await p.locator('[data-guide] [aria-label="Меню справки"]').click();
  chk(await until(p, () => !!document.querySelector('[data-guide-menu="1"]')), '«?» из тура не открыло меню');
  await p.locator('[data-guide] [aria-label="Закрыть"]').click();
  chk(await until(p, () => !document.querySelector('[data-guide]'), 3000), 'справка не закрылась');
  const after = await p.evaluate(() => ({
    q: (document.querySelector('[data-lq]') || { value: '' }).value,
    dialogs: [...document.querySelectorAll('[role="dialog"]')].length,
  }));
  chk(after.q === before, `поиск после справки «${after.q}»`);
  chk(after.dialogs === 0, `после выхода остались окна (${after.dialogs})`);
  chk(errs.length === 0, 'ошибки страницы: ' + errs.join(' | '));
  await p.close();
} finally {
  await browser.close();
  SITE.close();
}
assert.deepEqual(fails, [], 'Справка:\n  ' + fails.join('\n  '));
console.log('OK test_guide.browser: меню, «Вступают в силу» (6), «не рассм.», выход без изменения страницы');
