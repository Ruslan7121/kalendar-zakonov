// Форма «Предложить идею».
// 1) ответ через 4 с — «Отправлено. Спасибо.» (таймер 15 с не обрывает удачный медленный ответ).
// 2) запрос не завершается, а abort() ничего не делает (так Safari на iPhone оставляет зависший fetch) —
//    через короткий срок кнопка сама становится «Повторить», не остается на «Отправка…». Повтор уходит.
// 3) HTTP 500 сразу показывает ошибку, текст в поле остаётся, короткая идея даёт ссылку в бота.
// Без Playwright — SKIP. Запуск: node tests/js/test_idea_send.browser.mjs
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
  skip('браузер не запускается (' + String(e.message).split('\n')[0] + ')');
}
const SITE = await siteServer();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};
const bodyOf = (p) => p.evaluate(() => (document.querySelector('[data-gbody]') || {}).innerText || '');
const btnOf = (p) => p.evaluate(() => ((document.querySelector('[data-ideasend]') || {}).textContent || '').trim());

async function openIdea(p, text) {
  await p.goto(SITE.BASE + '?tab=l', { waitUntil: 'load' });
  await p.locator('[data-guidebtn]').first().click({ timeout: 15000 });
  await p.locator('[data-idea]').click();
  await p.locator('[data-ideatext]').fill(text);
}

try {
  // 1. Медленный успешный ответ
  {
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
    await openIdea(p, 'Проверка медленного ответа');
    await p.locator('[data-ideasend]').click();
    await sleep(6000);
    const txt = await bodyOf(p);
    assert.equal(posts, 1, 'POST /idea: ' + posts);
    assert.ok(txt.includes('Отправлено. Спасибо.'), 'нет «Отправлено» при ответе через 4 с: ' + txt);
    assert.ok(!txt.includes('Не отправилось'), 'ложная ошибка «Не отправилось»: ' + txt);
    await p.close();
  }

  // 2. Зависший fetch, abort не отклоняет промис — ошибка с таймера и повтор
  {
    const p = await browser.newPage({ ...pw.devices['iPhone 13'], locale: 'ru-RU' });
    let mode = 'hang';
    let release = () => {};
    const hung = new Promise((r) => {
      release = r;
    });
    let posts = 0;
    await p.route(/workers\.dev\/idea/, async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      const m = mode;
      posts++;
      if (m === 'hang') {
        await hung;
        try {
          await route.abort();
        } catch {}
        return;
      }
      return route.fulfill({
        status: 200,
        headers: { ...cors, 'content-type': 'application/json' },
        body: '{"ok":true}',
      });
    });
    const text = 'Проверка зависшей отправки идеи с телефона';
    try {
      await openIdea(p, text);
      // Патч после загрузки: abort() пустой, как на iPhone, когда зависший fetch не отклоняется.
      await p.evaluate(() => {
        window.__ideaTimeoutMs = 800;
        AbortController.prototype.abort = function () {};
      });
      await p.locator('[data-ideasend]').click();
      await sleep(200);
      assert.match(await btnOf(p), /Отправка/, 'кнопка сразу ушла с «Отправка…»');
      await sleep(2200);
      const mid = await bodyOf(p);
      assert.match(await btnOf(p), /Повторить/, 'нет «Повторить»: ' + (await btnOf(p)));
      assert.ok(mid.includes('Не отправилось'), 'нет ошибки при зависшем запросе: ' + mid);
      assert.ok(!mid.includes('Отправка'), 'кнопка осталась на «Отправка…»: ' + mid);
      assert.equal(await p.locator('[data-ideatext]').inputValue(), text, 'текст идеи стёрт');
      const botHref = decodeURIComponent((await p.locator('[data-ideabot]').getAttribute('href')) || '');
      assert.match(botHref, /[?&]text=Идея: Проверка зависшей/, 'длинная идея не черновик бота: ' + botHref);
      mode = 'ok';
      await p.locator('[data-ideasend]').click();
      await sleep(1000);
      const ok = await bodyOf(p);
      assert.ok(ok.includes('Отправлено. Спасибо.'), 'повтор не дошёл до «Отправлено»: ' + ok);
      assert.equal(posts, 2, 'повтор не отправил POST: ' + posts);
    } finally {
      release();
      await p.close();
    }
  }

  // 3. Отказ сервера — ошибка сразу, короткая идея ведёт в бота
  {
    const p = await browser.newPage({ ...pw.devices['iPhone 13'], locale: 'ru-RU' });
    await p.route(/workers\.dev\/idea/, async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      return route.fulfill({ status: 500, headers: { ...cors, 'content-type': 'text/plain' }, body: 'no' });
    });
    await openIdea(p, 'Фильтр');
    await p.evaluate(() => {
      window.__ideaTimeoutMs = 5000;
    });
    const t0 = Date.now();
    await p.locator('[data-ideasend]').click();
    await p.locator('[data-ideaerr]').waitFor({ timeout: 3000 });
    assert.ok(Date.now() - t0 < 2500, 'ошибка 500 ждала таймаут: ' + (Date.now() - t0) + ' мс');
    const href = await p.locator('[data-ideabot]').getAttribute('href');
    assert.match(href || '', /[?&]start=iz[\w-]+/, 'нет ссылки в бота: ' + href);
    assert.equal(await p.locator('[data-ideatext]').inputValue(), 'Фильтр');
    assert.match(await btnOf(p), /Повторить/);
    await p.close();
  }

  console.log('OK test_idea_send.browser: медленный успех, зависание → «Повторить», отказ 500');
} finally {
  await browser.close();
  SITE.close();
}
