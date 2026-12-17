import { siteServer } from './site_server.mjs';
import assert from 'node:assert/strict';
const pw = await import('playwright').catch(() => null);
if (!pw || !process.env.CHROME) {
  if (process.env.GD_REQUIRE_WEBKIT === '1' && process.env.GD_REQUIRE_BROWSER === '1')
    throw new Error('Chromium/Playwright required');
  console.log('SKIP test_large_text.browser: Playwright or CHROME unavailable');
  process.exit(0);
}
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const site = await siteServer();
try {
  for (const width of [320, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: 800 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    await p.goto(site.BASE);
    await p.waitForSelector('[data-ltoday]');
    for (const k of 'icdl') {
      await p.locator('[data-mnavic="' + k + '"]').click();
      await p.waitForSelector('[data-tab="' + k + '"] [data-swipe]');
      await p.waitForTimeout(450);
      const result = await p.evaluate(() => {
        const el = document.querySelector('[data-swipe]');
        const nodes = [...el.querySelectorAll('*')].filter((n) =>
          [...n.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim()),
        );
        const before = el.scrollWidth - el.clientWidth;
        const sizes = nodes.map((n) => parseFloat(getComputedStyle(n).fontSize));
        nodes.forEach((n, i) => n.style.setProperty('font-size', sizes[i] * 1.5 + 'px', 'important'));

        // Check the visible text of controls that must wrap, ignoring decorative overflow.
        const clipped = nodes.filter(
          (n) =>
            n.matches('[data-omtile] span,[data-ifr] span,[data-imtile] [data-sread],[role=tab]') &&
            n.clientWidth &&
            (n.scrollWidth > n.clientWidth + 2 || n.getBoundingClientRect().right > innerWidth + 1),
        );
        return {
          count: nodes.length,
          clipped: clipped.map((n) => n.textContent.slice(0, 40)),
          growth: el.scrollWidth - el.clientWidth - before,
        };
      });
      assert.ok(result.count > 0);
      assert.deepEqual(result.clipped, [], width + ' ' + k + ' clipped labels');
      assert.ok(result.growth <= 2, width + ' ' + k + ' horizontal overflow increased');
    }
    await p.close();
  }
} finally {
  await browser.close();
  site.close();
}
