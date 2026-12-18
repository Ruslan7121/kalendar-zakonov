import assert from 'node:assert/strict';
import { siteServer } from './site_server.mjs';

const pw = await import('playwright').catch(() => null);
if (!pw || !process.env.CHROME) {
  if (process.env.GD_REQUIRE_BROWSER === '1') throw new Error('Chromium/Playwright required');
  console.log('SKIP test_tab_motion.browser: Playwright or CHROME unavailable');
  process.exit(0);
}

// Measure through the first active frame and the next 300 ms of background work.
// Report frame times separately from deterministic assertions on shared CI runners.
async function measure() {
  const clip = document.querySelector('[data-swclip]');
  const width = clip.clientWidth;
  const tap = (key) =>
    document
      .querySelector('[data-mnavic="' + key + '"]')
      .closest('button')
      .click();
  const active = () => clip.querySelector('[data-swipe]');
  const lists = [...clip.querySelectorAll('[data-tab="l"],[data-tab="i"]')];
  let moved = false;
  const observer = new MutationObserver((records) => {
    if (records.some((r) => [...r.removedNodes].some((node) => lists.includes(node)))) moved = true;
  });
  observer.observe(clip, { childList: true });
  let during = 0,
    after = 0;
  const latencies = [],
    frames = [];
  for (const key of 'ililil') {
    const previous = active();
    const start = performance.now();
    let last = start,
      activated = 0;
    tap(key);
    do {
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      frames.push(now - last);
      if (now - last > 50) {
        if (activated) after++;
        else during++;
      }
      last = now;
      if (clip.clientWidth !== width) throw new Error('Изменилась ширина при переходе на ' + key);
      if (!previous.isConnected) throw new Error('Пересоздан соседний список');
      if (!activated && active()?.parentElement.dataset.tab === key) activated = now;
      if (now - start > 4000) throw new Error('Завис переход на ' + key);
    } while (!activated || last - activated < 300);
    if (!active().querySelector('[data-srcfoot] [data-srcs]') || clip.querySelectorAll('[data-srcfoot]').length !== 1)
      throw new Error('Источники должны принадлежать активной вкладке');
    latencies.push(Math.round(activated - start));
  }
  observer.disconnect();
  if (lists.length !== 2 || moved) throw new Error('Список перемещён в DOM при переключении вкладок');
  tap('i');
  await new Promise((resolve) => setTimeout(resolve, 70));
  tap('l');
  frames.sort((a, b) => a - b);
  return {
    latencies,
    p95: Math.round(frames[Math.floor(frames.length * 0.95)]),
    over50: during + after,
    during,
    after,
    max: Math.round(frames.at(-1)),
  };
}

const site = await siteServer();
try {
  for (const engine of ['chromium', 'webkit']) {
    if (engine === 'webkit' && !process.env.GD_REQUIRE_WEBKIT && !process.env.KZ_WEBKIT) continue;
    const browser = await pw[engine].launch(
      engine === 'chromium' ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
    );
    try {
      for (const colorScheme of ['light', 'dark']) {
        const page = await browser.newPage({ ...pw.devices['iPhone 13'], colorScheme, timezoneId: 'Europe/Moscow' });
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(site.BASE + '/?tab=l');
        await page.waitForSelector('[data-tab=i] [data-swwarm]', { state: 'attached' });
        await page.waitForTimeout(1200);
        console.log(engine, colorScheme, JSON.stringify(await page.evaluate(measure)));
        await page.waitForFunction(
          () =>
            document.querySelector('[data-tab=l] > [data-swipe]') &&
            !document.documentElement.hasAttribute('data-swiping') &&
            !document.querySelector('[data-swpeek]'),
          null,
          { timeout: 4000 },
        );
        assert.deepEqual(errors, []);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  site.close();
}
