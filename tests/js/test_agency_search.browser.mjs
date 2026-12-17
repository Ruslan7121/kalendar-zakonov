// Broad search renders the archive in batches without changing the full match count.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { siteServer } from './site_server.mjs';
import { ROOT } from './load_canvas.mjs';

const req = createRequire(import.meta.url);
let pw;
for (const p of [ROOT, '/opt/node-tools/node_modules', process.env.PW_NODE_PATH].filter(Boolean)) {
  try {
    pw = req(req.resolve('playwright', { paths: [p] }));
    break;
  } catch {}
}
if (!pw && (process.env.GD_REQUIRE_WEBKIT === '1' || process.env.GD_REQUIRE_BROWSER === '1'))
  throw Error('Playwright required');
if (!pw) {
  console.log('SKIP agency search (Playwright unavailable)');
  process.exit(0);
}
const site = await siteServer();
const select = '[data-cpane="days"]';
const count = (page) =>
  page.locator(select).evaluate((el) => Number(el.textContent.match(/Найдено по запросу:\s*(\d+)/)?.[1]));
try {
  for (const [name, type, options, required] of [
    [
      'Chrome',
      pw.chromium,
      { executablePath: process.env.CHROME, args: ['--no-sandbox'] },
      process.env.GD_REQUIRE_BROWSER,
    ],
    ['WebKit', pw.webkit, {}, process.env.GD_REQUIRE_WEBKIT],
  ]) {
    let browser;
    try {
      if (name === 'Chrome' && !process.env.CHROME) throw Error('CHROME unavailable');
      browser = await type.launch(options);
    } catch (e) {
      if (required === '1') throw e;
      console.log('SKIP agency search ' + name);
      continue;
    }
    try {
      for (const colorScheme of ['light', 'dark']) {
        const p = await browser.newPage({
          ...pw.devices['iPhone 13'],
          locale: 'ru-RU',
          timezoneId: 'Europe/Moscow',
          colorScheme,
        });
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        // Validate keyboard/manual continuation even without IntersectionObserver.
        if (colorScheme === 'light')
          await p.addInitScript(() => {
            window.IntersectionObserver = undefined;
          });
        await p.goto(site.BASE + '/?tab=c&q=zzzzzzzz');
        await p.waitForSelector(select);
        await p.waitForLoadState('networkidle');
        await p.waitForTimeout(1500);
        await p.locator('[data-cq]').fill('б');
        await p.waitForSelector('[data-agency-more]');
        const total = await count(p);
        assert.ok(total > 100, 'broad search count');
        const first = await p.locator(select).evaluate((el) => el.querySelectorAll('*').length);
        assert.ok(first < 5000, name + ' renders too many initial search elements: ' + first);
        if (colorScheme === 'light') {
          await p.locator('[data-agency-more] button').click();
        } else {
          await p.locator('[data-agency-more]').scrollIntoViewIfNeeded();
        }
        await p.waitForFunction(
          ([sel, n]) => document.querySelector(sel).querySelectorAll('*').length > n,
          [select, first],
        );
        assert.equal(await count(p), total, 'paging must not change count');
        await p.locator('[data-cq]').fill('форели');
        await p.waitForFunction((sel) => {
          const el = document.querySelector(sel);
          const n = Number(el?.textContent.match(/Найдено по запросу:\s*(\d+)/)?.[1]);
          return n > 0 && n < 40 && !el.querySelector('[data-agency-more]');
        }, select);
        assert.equal(await p.locator('[data-recovery]').count(), 0);
        assert.deepEqual(
          errors.filter((msg) => !/access control checks/.test(msg)),
          [],
        );
        console.log('OK agency search', name, colorScheme, 'total', total, 'initial nodes', first);
        await p.close();
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  site.close();
}
