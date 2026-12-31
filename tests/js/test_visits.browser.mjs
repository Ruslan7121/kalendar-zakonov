import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const pw = await import('playwright').catch(() => null);
const required = process.env.GD_REQUIRE_BROWSER === '1' || process.env.GD_REQUIRE_WEBKIT === '1';
if (!pw) {
  if (required) throw Error('Playwright required');
  console.log('SKIP test_visits.browser: Playwright unavailable');
  process.exit(0);
}
const script = await readFile(new URL('../../src/ui/visits.mjs', import.meta.url), 'utf8');
const origin = 'https://ruslan7121.github.io',
  pageUrl = origin + '/kalendar-zakonov/visits-test';
const endpoint = 'https://statistics.invalid';
let ran = 0;
for (const engine of ['chromium', 'webkit']) {
  if (engine === 'chromium' && !process.env.CHROME) {
    if (process.env.GD_REQUIRE_BROWSER === '1') throw Error('Chromium required');
    continue;
  }
  let browser;
  try {
    browser = await pw[engine].launch(
      engine === 'chromium' ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {},
    );
  } catch (e) {
    if (required) throw e;
    continue;
  }
  try {
    const ctx = await browser.newContext({ ...pw.devices['iPhone 13'] });
    const calls = [];
    // Intercept ALL traffic, including the Github origin. No visit is ever sent to the real site/worker.
    await ctx.route('**/*', async (route) => {
      const req = route.request(),
        url = req.url();
      if (url === pageUrl)
        return route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0}#go{position:fixed;inset:0;width:100%;height:100%;touch-action:manipulation}</style><button id="go">Открыть</button><script type="module">import {trackVisits} from "./visits.mjs"; trackVisits("https://statistics.invalid"); window.trackerReady=true;</script>',
        });
      if (url === origin + '/kalendar-zakonov/visits.mjs')
        return route.fulfill({ contentType: 'text/javascript', body: script });
      if (url.startsWith(endpoint + '/')) {
        const headers = await req.allHeaders();
        calls.push({ url, body: req.postData(), origin: headers.origin, mode: headers['sec-fetch-mode'] });
        const ticket = url.endsWith('/visit-ticket');
        return route.fulfill({
          status: ticket ? 200 : 204,
          ...(ticket ? { body: 'ticket' } : {}),
          headers: { 'access-control-allow-origin': origin },
        });
      }
      return route.abort();
    });
    const page = await ctx.newPage();
    // Exercise real input events in the intercepted test page only.
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    await page.goto(pageUrl);
    await page.waitForFunction(() => window.trackerReady === true);
    await page.evaluate(() =>
      document.querySelector('#go').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })),
    );
    await page.waitForTimeout(200);
    assert.equal(calls.length, 0);
    // Fixed mobile viewport; a real touchscreen event, not locator hit-testing.
    await page.touchscreen.tap(100, 100);
    await page.waitForTimeout(5000);
    assert.equal(calls.length, 2, JSON.stringify(calls));
    assert.equal(calls[0].url, endpoint + '/visit-ticket');
    assert.equal(calls[1].url, endpoint + '/visit-verified');
    assert.equal(calls[1].body, calls[0].body + ' ticket');
    for (const c of calls) {
      assert.equal(c.origin, origin);
      if (c.mode) assert.equal(c.mode, 'cors');
    }
    await page.reload();
    await page.waitForFunction(() => window.trackerReady === true);
    assert.equal(calls.length, 2);
    // Fixed mobile viewport; a real touchscreen event, not locator hit-testing.
    await page.touchscreen.tap(100, 100);
    await page.waitForTimeout(5000);
    assert.equal(calls.length, 4);
    assert.equal(calls[2].body, calls[0].body, 'ID must survive reload');
    console.log('OK visits.browser:', engine, 'trusted input, Origin, stable ID (mocked)');
    ran++;
  } finally {
    await browser.close();
  }
}
if (!ran && required) throw Error('No browser checked');
