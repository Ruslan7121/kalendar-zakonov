// Кнопка «Сегодня» на «Пленарных заседаниях»: первое нажатие — последний день с голосованиями,
// второе (если сегодня голосований нет) — окно «Почему сегодня нет голосований». Если голосования есть, окно не открывается.
// Без Playwright/WebKit — SKIP (при GD_REQUIRE_WEBKIT=1 — падает). Запуск: node tests/js/test_why.browser.mjs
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
  } catch {
    /* еще не установлен */
  }
}
const skip = (why) => {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit: ' + why);
  console.log('SKIP test_why.browser: ' + why);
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (page, fn, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn).catch(() => false)) return true;
    await sleep(80);
  }
  return false;
};

async function openAt(iso) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    colorScheme: 'light',
  });
  await page.clock.install({ time: new Date(iso) });
  await page.goto(SITE.BASE + '/?tab=i', { waitUntil: 'load' });
  assert.ok(await until(page, () => !!document.querySelector('[data-immode]'), 15000), 'нет выбора периода');
  await sleep(400);
  return page;
}

try {
  // 09.12.2026 — день с голосованиями: повторное нажатие окна не открывает (кнопки «Сегодня» на этом дне нет)
  {
    const page = await openAt('2026-12-09T12:00:00+03:00');
    assert.equal(await page.locator('[data-why]').count(), 0, 'окно открыто само');
    const lab0 = await page.locator('[data-imlabel]').innerText();
    await page.locator('[data-imprev]').click();
    await sleep(300);
    assert.ok(await page.locator('[data-imtoday]').count(), 'на другом дне нет «Сегодня»');
    await page.locator('[data-imtoday]').click();
    await sleep(400);
    assert.equal(await page.locator('[data-imlabel]').innerText(), lab0, '«Сегодня» не вернуло последний день');
    assert.equal(await page.locator('[data-imtoday]').count(), 0, 'в день с голосованиями кнопка осталась');
    assert.equal(await page.locator('[data-why]').count(), 0, 'в день с голосованиями открылось окно');
    await page.close();
  }
  // 11.12.2026 — голосований нет: первое нажатие только переходит, второе открывает окно
  {
    const page = await openAt('2026-12-11T12:00:00+03:00');
    const lab0 = await page.locator('[data-imlabel]').innerText();
    await page.locator('[data-imprev]').click();
    await sleep(300);
    await page.locator('[data-imtoday]').click();
    await sleep(400);
    assert.equal(await page.locator('[data-imlabel]').innerText(), lab0, 'первое нажатие не вернуло день');
    assert.equal(await page.locator('[data-why]').count(), 0, 'первое нажатие открыло окно');
    assert.ok(await page.locator('[data-imtoday]').count(), 'на последнем дне без голосований сегодня нет кнопки');
    await page.locator('[data-imtoday]').click();
    assert.ok(await until(page, () => !!document.querySelector('[data-why]')), 'второе нажатие не открыло окно');
    assert.equal(await page.locator('#why-title').innerText(), 'Почему сегодня нет голосований', 'заголовок окна');
    assert.equal(await page.locator('[data-whydate]').innerText(), '11.12.2026', 'дата в окне');
    assert.ok(
      await until(page, () => document.querySelector('[data-whytext]')?.textContent?.includes('не назначено'), 8000),
      'текст причины: ' + (await page.locator('[data-whytext]').innerText()),
    );
    assert.ok(
      await until(
        page,
        () => document.querySelector('[data-whynext]')?.textContent === 'Следующее заседание: 15.12.2026',
        8000,
      ),
      'следующее заседание: ' +
        (await page
          .locator('[data-whynext]')
          .innerText()
          .catch(() => '')),
    );
    const box = await page.locator('[data-why]').boundingBox();
    assert.ok(box && box.width <= 390 && box.x >= 0, 'окно шире телефона');
    await page.locator('[data-whyclose]').last().click();
    await sleep(200);
    assert.equal(await page.locator('[data-why]').count(), 0, '«Закрыть» не закрыло окно');
    await page.locator('[data-imtoday]').click();
    assert.ok(await until(page, () => !!document.querySelector('[data-why]')), 'повторное открытие');
    await page.keyboard.press('Escape');
    await sleep(200);
    assert.equal(await page.locator('[data-why]').count(), 0, 'Escape не закрыл окно');
    await page.close();
  }
  console.log('OK test_why.browser: первое нажатие переходит, второе открывает окно только без голосований сегодня');
} finally {
  await browser.close();
  SITE.close();
}
