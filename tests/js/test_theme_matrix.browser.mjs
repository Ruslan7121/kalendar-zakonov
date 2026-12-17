import assert from 'node:assert/strict';
import { siteServer } from './site_server.mjs';

const pw = await import('playwright').catch(() => null);
if (!pw || !process.env.CHROME) {
  if (process.env.GD_REQUIRE_BROWSER === '1') throw new Error('Chromium/Playwright required');
  console.log('SKIP test_theme_matrix.browser: Playwright or CHROME unavailable');
  process.exit(0);
}
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const site = await siteServer();
try {
  for (const width of [390, 1366]) {
    for (const colorScheme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        isMobile: width === 390,
        hasTouch: width === 390,
        colorScheme,
        locale: 'ru-RU',
        timezoneId: 'Europe/Moscow',
      });
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        for (const [key, selector] of [
          ['l', '[data-lq]'],
          ['i', width === 390 ? '[data-iq]' : '[data-itogi]'],
          ['c', '[data-cq]'],
          ['d', width === 390 ? '[data-nq]' : '[data-nday]'],
        ]) {
          await page.goto(site.BASE + '/?tab=' + key);
          await page.waitForSelector(selector);
          const label = width + ' ' + colorScheme + ' ' + key;
          assert.equal(
            await page.locator('[data-theme-switch]').first().getAttribute('aria-label'),
            colorScheme === 'dark' ? 'Светлая тема' : 'Темная тема',
            label,
          );
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label);
          assert.equal(await page.locator('[data-recovery],[data-gd-load=err]').count(), 0, label);
        }
        assert.deepEqual(errors, [], width + ' ' + colorScheme);
      } finally {
        await context.close();
      }
    }
  }
  console.log('OK test_theme_matrix: 4 вкладки × 2 темы × телефон/ПК, Chrome');
} finally {
  await browser.close();
  site.close();
}
