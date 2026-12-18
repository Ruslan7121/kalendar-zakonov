import assert from 'node:assert/strict';
import fs from 'node:fs';
import { siteServer } from './site_server.mjs';

const pw = await import('playwright').catch(() => null);
if (!pw || !process.env.CHROME) {
  if (process.env.GD_REQUIRE_WEBKIT === '1' || process.env.GD_REQUIRE_BROWSER === '1')
    throw Error('Playwright and Chrome required');
  console.log('SKIP test_law_month: Playwright or Chrome unavailable');
  process.exit(0);
}
const { months } = JSON.parse(fs.readFileSync('data/core.json', 'utf8')).LAWS;
const site = await siteServer();
try {
  for (const engine of ['chromium', 'webkit']) {
    const b = await pw[engine].launch(
      engine === 'chromium' ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
    );
    try {
      const p = await b.newPage({
        ...pw.devices['iPhone 13'],
        timezoneId: 'Europe/Moscow',
        colorScheme: engine === 'webkit' ? 'dark' : 'light',
      });
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.setDefaultTimeout(6000);
      const check = async (key) => {
        await p.locator('[data-law-page="' + key + '"]').waitFor();
        const ids = await p.locator('[data-lo]').evaluateAll((rows) => rows.map((el) => el.dataset.lo));
        assert.deepEqual(ids.sort(), months[key].map((_, i) => key + '#' + i).sort());
        assert.equal(await p.locator('[data-ltoday]').count(), Number(key === '12.2026'));
      };
      const centered = () =>
        p.waitForFunction(() => {
          const rect = (k) => document.querySelector('[data-' + k + ']').getBoundingClientRect();
          const row = rect('ltoday');
          return Math.abs(row.top + row.bottom - rect('lmonth').bottom - rect('mnav').top) < 4;
        });
      const swipe = async (dx, dy = 0) =>
        p.locator('[data-lmonth]').evaluate(
          (el, [x, y]) => {
            for (const type of ['touchstart', 'touchend']) {
              const event = new Event(type, { bubbles: true });
              const start = type === 'touchstart';
              const pt = { clientX: start ? 190 : 190 + x, clientY: start ? 100 : 100 + y };
              Object.assign(event, { touches: start ? [pt] : [], changedTouches: [pt] });
              el.dispatchEvent(event);
            }
          },
          [dx, dy],
        );
      await p.clock.setFixedTime(new Date('2026-12-18T12:00:00+03:00'));
      await p.goto(site.BASE);
      await check('12.2026');
      await centered();
      for (const side of ['future', 'past']) {
        const dates = await p
          .locator('[data-law-side=' + side + '] [data-lday]')
          .evaluateAll((es) => es.map((e) => Number(e.dataset.lday.slice(0, 2))));
        assert(dates.length && dates.every((d) => (side === 'future' ? d > 18 : d <= 18)));
        assert.deepEqual(
          dates,
          [...dates].sort((a, b) => b - a),
        );
      }
      await swipe(70, 120);
      await check('12.2026');
      await swipe(-110);
      await check('01.2027');
      await swipe(110);
      await check('12.2026');
      await centered();
      const openFromTop = async (key) => {
        await p.locator('[data-law-next]').click();
        await check(key);
        const earliest = months[key].map((law) => law.d).sort()[0];
        const offset = await p
          .locator('[data-lday="' + earliest + '"]')
          .evaluate(
            (day) =>
              day.getBoundingClientRect().top - document.querySelector('[data-lmonth]').getBoundingClientRect().bottom,
          );
        assert(Math.abs(offset) <= 2, engine + ' ' + earliest + ' offset ' + offset);
      };
      await openFromTop('01.2027');
      await p.locator('[data-lmonth] [aria-label="Предыдущий месяц"]').click();
      await check('12.2026');
      await centered();
      await p.locator('[data-lmonth] [aria-label="Предыдущий месяц"]').click();
      await check('11.2026');
      await p.locator('[data-lq]').fill('налог');
      await p.waitForFunction(
        () => new Set([...document.querySelectorAll('[data-lo]')].map((e) => e.dataset.lo.split('#')[0])).size > 1,
      );
      await p.locator('[data-lq]').fill('');
      await check('11.2026');
      await openFromTop('12.2026');
      await p.locator('[data-lq]').fill('налог');
      await p.locator('[data-lfound]').waitFor();
      await p.locator('[data-lq]').fill('');
      await check('12.2026');
      await centered();
      await p.locator('[data-lmonth] [aria-label="Предыдущий месяц"]').click();
      await check('11.2026');
      await p.locator('[data-current-month]').click();
      await centered();
      for (const d of ['01', '31']) {
        await p.clock.setFixedTime(new Date('2026-12-' + d + 'T12:00:00+03:00'));
        await p.reload();
        await check('12.2026');
        await centered();
      }
      await p.goto(site.BASE + '/?lm=02.2027');
      await check('02.2027');
      assert.deepEqual(errors, []);
      console.log('OK', engine, 'one month, navigation, archive search, centering');
    } finally {
      await b.close();
    }
  }
} finally {
  site.close();
}
