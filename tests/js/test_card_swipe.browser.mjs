// Мобильное окно: короткий жест, прокрутка, отмена и смахивание в WebKit.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw, browser;
for (const dir of [process.env.PW_NODE_PATH, ROOT, '/opt/node-tools/node_modules'].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [dir] }));
    browser = await pw.webkit.launch();
    break;
  } catch {}
}
if (!browser) {
  if (process.env.GD_REQUIRE_WEBKIT === '1') throw new Error('WebKit не запускается');
  console.log('SKIP test_card_swipe.browser: нет WebKit');
  process.exit(0);
}
const site = await siteServer();
try {
  const ctx = await browser.newContext({ ...pw.devices['iPhone 13'], reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(site.BASE + '/?tab=i&d=15.12.2026&v=137022');
  const modal = page.locator('[data-gdwin]');
  await modal.waitFor();
  const swipe = (sel, moves, options = {}) =>
    page.evaluate(
      ({ sel, moves, options }) => {
        const target = document.querySelector(sel);
        if (options.scroll) document.querySelector('[data-gdscroll]').scrollTop = options.scroll;
        const r = target.getBoundingClientRect();
        const fire = (type, dy) => {
          const touch = { identifier: 1, clientX: r.left + 100, clientY: r.top + 7 + dy };
          const e = new Event(type, { bubbles: true, cancelable: !options.nonCancelable });
          Object.defineProperty(e, 'touches', { value: type === 'touchmove' || type === 'touchstart' ? [touch] : [] });
          target.dispatchEvent(e);
        };
        fire('touchstart', 0);
        for (const y of moves) fire('touchmove', y);
        fire(options.cancel ? 'touchcancel' : 'touchend', moves.at(-1));
      },
      { sel, moves, options },
    );
  await swipe('[data-gdgrab]', [180], { cancel: true });
  assert.equal(await modal.count(), 1, 'прерванный жест не закрывает окно');
  await swipe('[data-gdgrab]', [12, 18]);
  assert.equal(await modal.count(), 1, 'короткое движение не закрывает окно');
  await page.locator('[data-gdscroll]').evaluate((el) => (el.scrollTop = 160));
  assert.ok(await page.locator('[data-gdscroll]').evaluate((el) => el.scrollTop > 1));
  await swipe('[data-gdscroll]', [180]);
  assert.equal(await modal.count(), 1, 'прокрутка текста не закрывает окно');
  await swipe('[data-gdgrab]', [160], { nonCancelable: true });
  await modal.waitFor({ state: 'detached' });
  await page.goto(site.BASE + '/?tab=i&d=15.12.2026&v=137022');
  await modal.waitFor();
  await swipe('[data-gdscroll]', [120]);
  await modal.waitFor({ state: 'detached' });
} finally {
  site.close();
  await browser.close();
}
console.log('OK test_card_swipe.browser: жест с ручки и сверху текста, короткое движение, скролл, отмена');
