import { siteServer } from './site_server.mjs';
import assert from 'node:assert/strict';
const pw = await import('playwright').catch(() => null);
if (!pw || !process.env.CHROME) {
  if (process.env.GD_REQUIRE_WEBKIT === '1' && process.env.GD_REQUIRE_BROWSER === '1')
    throw new Error('Chromium/Playwright required');
  console.log('SKIP test_performance.browser: Playwright or CHROME unavailable');
  process.exit(0);
}
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
const site = await siteServer();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const session = await page.context().newCDPSession(page);
  await page.goto(site.BASE);
  await page.waitForSelector('[data-ltoday]');
  const loadMs = await page.evaluate(() => Math.round(performance.now()));
  const heap = [];
  const cycles = Number(process.env.CYCLES || 4);
  assert.ok(Number.isInteger(cycles) && cycles >= 3);
  const metrics = {};
  for (let n = 0; n < cycles; n++) {
    for (const key of 'icdl') {
      const ms = await page.evaluate(async (k) => {
        const start = performance.now();
        document
          .querySelector('[data-mnavic="' + k + '"]')
          .closest('button')
          .click();
        while (!document.querySelector('[data-tab="' + k + '"] [data-swipe]')) {
          if (performance.now() - start > 5000) throw Error(k);
          await new Promise(requestAnimationFrame);
        }
        return Math.round(performance.now() - start);
      }, key);
      await page.waitForTimeout(400);
      if (key === 'd' && (await page.locator('[data-swipe]').evaluate((el) => el.scrollHeight <= el.clientHeight))) {
        await page.fill('[data-nq]', 'России');
        await page.waitForFunction(() => document.querySelector('[data-newsday]'));
        await page.waitForTimeout(500);
      }
      const data = await page.evaluate(async () => {
        const pane = document.querySelector('[data-swipe]');
        const max = pane.scrollHeight - pane.clientHeight;
        const frames = [];
        if (max > 0) {
          const top = pane.scrollTop;
          let prev = await new Promise(requestAnimationFrame);
          for (let i = 0; i < 40; i++) {
            pane.scrollTop = top + (top > max / 2 ? -1 : 1) * Math.min(900, max / 2) * Math.sin((Math.PI * i) / 39);
            const t = await new Promise(requestAnimationFrame);
            frames.push(t - prev);
            prev = t;
          }
          pane.scrollTop = top;
        }
        return { frames, max };
      });
      const m = (metrics[key] ??= { tabMs: [], frames: [] });
      m.tabMs.push(ms);
      m.frames.push(...data.frames);
      assert.equal(await page.locator('[data-recovery],[data-gd-load=err]').count(), 0);
    }
    await session.send('HeapProfiler.collectGarbage');
    heap.push(Math.round((await session.send('Runtime.getHeapUsage')).usedSize / 104857.6) / 10);
  }
  assert.deepEqual(errors, []);
  for (const m of Object.values(metrics)) {
    const a = m.frames.sort((x, y) => x - y);
    m.p95FrameMs = a.length ? Math.round(a[Math.floor(a.length * 0.95)]) : null;
    m.framesOver50ms = a.filter((x) => x > 50).length;
    m.samples = a.length;
    delete m.frames;
  }
  console.log(JSON.stringify({ loadMs, heapMiB: heap, metrics }));
  assert.ok(heap.at(-1) < heap[1] + 16, 'Retained JS heap grew by 16 MiB or more');
} finally {
  await browser.close();
  site.close();
}
