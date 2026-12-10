// 10.12.2026: форма «Предложить идею» — ответ сервера через 4 с (раньше клиент обрывал запрос через 2,5 с и писал «Не отправилось»,
// хотя идея дошла). Без Playwright/WebKit — SKIP. Запуск: node tests/js/test_idea_send.browser.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw = null;
for (const p of [ROOT, '/opt/node-tools/node_modules', process.env.PW_NODE_PATH].filter(Boolean)) {
  try {
    try {
      pw = req(req.resolve('playwright', { paths: [p] }));
    } catch {
      pw = req(req.resolve('playwright-core', { paths: [p] }));
    }
    break;
  } catch {}
}
const skip = (why) => {
  console.log('SKIP test_idea_send.browser: ' + why);
  process.exit(0);
};
if (!pw) skip('нет playwright');
let browser;
try {
  try {
    browser = await pw.webkit.launch();
  } catch {
    browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  }
} catch (e) {
  skip('WebKit не запускается (' + String(e.message).split('\n')[0] + ')');
}
const SITE = await siteServer();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};
try {
  const p = await browser.newPage({ ...pw.devices['iPhone 13'], locale: 'ru-RU' });
  let posts = 0;
  await p.route(/workers\.dev\/idea/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    posts++;
    await sleep(4000);
    return route.fulfill({
      status: 200,
      headers: { ...cors, 'content-type': 'application/json' },
      body: '{"ok":true}',
    });
  });
  await p.goto(SITE.BASE + '?tab=l', { waitUntil: 'load' });
  await p.locator('[data-guidebtn]').first().click({ timeout: 15000 });
  await p.locator('[data-idea]').click();
  await p.locator('[data-ideatext]').fill('Проверка медленного ответа');
  await p.locator('[data-ideasend]').click();
  await sleep(6000);
  const txt = await p.evaluate(() => (document.querySelector('[data-gbody]') || {}).innerText || '');
  assert.equal(posts, 1, 'POST /idea: ' + posts);
  assert.ok(txt.includes('Отправлено. Спасибо.'), 'нет «Отправлено» при ответе через 4 с: ' + txt);
  assert.ok(!txt.includes('Не отправилось'), 'ложная ошибка «Не отправилось»: ' + txt);
  console.log('OK test_idea_send.browser: ответ через 4 с — «Отправлено. Спасибо.»');
} finally {
  await browser.close();
  SITE.close();
}
