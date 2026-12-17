import assert from 'node:assert/strict';
import { siteServer } from './site_server.mjs';

const pw = await import('playwright').catch(() => null);
if (!pw || !process.env.CHROME) {
  if (process.env.GD_REQUIRE_WEBKIT === '1' && process.env.GD_REQUIRE_BROWSER === '1')
    throw new Error('Chromium/Playwright required');
  console.log('SKIP test_recovery.browser: Playwright or CHROME unavailable');
  process.exit(0);
}
const site = await siteServer();
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('gd_favs', '{');
    localStorage.setItem('kz_my_v1', 'not-json');
  });
  let broken = true;
  await p.route('**/core.*.json', (r) => (broken ? r.fulfill({ json: { unknown: true } }) : r.continue()));
  await p.goto(site.BASE);
  await p.locator('[data-gd-load=fatal]').waitFor();
  broken = false;
  await p.locator('[data-gd-load=fatal] button').click();
  await p.locator('[data-swipe] [data-ltoday]').waitFor();
  const first = await p.locator('[data-swipe] [data-lo]').count();
  assert.ok(first > 0);
  const input = p.locator('[data-lq]');
  for (const term of ['нал', 'налог', 'пенс', 'налог', '']) await input.fill(term);
  await p.waitForFunction((n) => document.querySelectorAll('[data-swipe] [data-lo]').length === n, first);
  const runs = process.env.KZ_STRESS === '1' ? 100 : 4;
  for (let i = 0; i < runs; i++) {
    const k = 'icdl'[i % 4];
    await p.evaluate(
      (tab) =>
        document
          .querySelector('[data-mnavic="' + tab + '"]')
          .closest('button')
          .click(),
      k,
    );
    await p.locator('[data-tab="' + k + '"] [data-swipe]').waitFor({ state: 'attached' });
    assert.equal(await p.locator('[data-swipe]').count(), 1);
  }
  await p.waitForFunction(() => !document.documentElement.hasAttribute('data-swiping'));
  for (let i = 0; i < runs; i++) {
    if (runs > 4 && i % 10 === 0) console.log('cycle', i, errors);
    await p
      .locator('[data-swipe] [data-lo] .gd-row')
      .nth(i % first)
      .evaluate((el) => el.click());
    await p.locator('[data-lbody]').waitFor();
    if (i === 1) await p.waitForTimeout(350);
    assert.equal(await p.locator('[data-lbody]').count(), 1, 'Previous close dismissed the next card');
    await p.evaluate(() =>
      document.querySelector('[data-lbody]')?.closest('[data-gdwin]')?.querySelector('[data-gdclose]')?.click(),
    );
    await p.locator('[data-lbody]').waitFor({ state: 'detached' });
  }
  await p.waitForFunction(() => !history.state?.gdm);
  assert.equal(await p.locator('[data-recovery]').count(), 0);
  assert.equal(await p.locator('[data-swipe] [data-lo]').count(), first);
  assert.deepEqual(errors, []);
  console.log('OK test_recovery.browser', { runs, first });
} finally {
  await browser.close();
  site.close();
}
