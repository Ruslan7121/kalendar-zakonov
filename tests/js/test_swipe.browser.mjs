// The tab gesture must not commit React or remeasure the tab pill on an unrelated render.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { siteServer } from './site_server.mjs';

const which = (c) => {
  try {
    return execFileSync('sh', ['-c', `command -v ${c}`])
      .toString()
      .trim();
  } catch {
    return '';
  }
};
const CHROME =
  process.env.CHROME ||
  ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map(which).find(Boolean);
if (!CHROME) {
  if (process.env.GD_REQUIRE_BROWSER === '1') throw new Error('Chrome не найден');
  console.log('SKIP test_swipe.browser: нет Chrome');
  process.exit(0);
}

const SITE = await siteServer();
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-swipe-'));
const ch = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    `--user-data-dir=${prof}`,
    '--remote-debugging-port=0',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
const wsUrl = await new Promise((ok, no) => {
  let b = '';
  const t = setTimeout(() => no(new Error('Chrome не запустился')), 60000);
  ch.stderr.on('data', (x) => {
    b += x;
    const m = b.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) {
      clearTimeout(t);
      ok(m[1]);
    }
  });
});
const ws = new WebSocket(wsUrl);
await new Promise((ok, no) => {
  ws.onopen = ok;
  ws.onerror = no;
});
let seq = 0;
const wait = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) {
    const [ok, no] = wait.get(m.id);
    wait.delete(m.id);
    m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result);
  }
};
const cmd = (method, params = {}, sessionId) =>
  new Promise((ok, no) => {
    const id = ++seq;
    wait.set(id, [ok, no]);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (s, x) => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true }, s)).result.value;

try {
  const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cmd('Target.attachToTarget', { targetId, flatten: true });
  await cmd('Page.enable', {}, s);
  await cmd('Runtime.enable', {}, s);
  await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }, s);
  await cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 }, s);
  await cmd('Page.navigate', { url: SITE.BASE + '/' }, s);
  const ready = await (async () => {
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      if (await ev(s, `!!document.querySelector('[data-mnav]') && !!document.querySelector('[data-swwarm]')`))
        return true;
      await sleep(200);
    }
    return false;
  })();
  assert.equal(ready, true, 'соседняя вкладка не смонтирована до жеста');

  await ev(
    s,
    `(() => {
    window.__kzPeekWrites = 0;
    new MutationObserver((records) => { window.__kzPeekWrites += records.length; })
      .observe(document.querySelector('[data-swclip]'), { subtree: true, attributes: true, attributeFilter: ['data-swpeek', 'data-swwarm'] });
  })()`,
  );
  const before = await ev(
    s,
    `({ paints: window.__kzPaints || 0, x: getComputedStyle(document.querySelector('[data-swlayer][data-tab="i"]')).transform })`,
  );
  for (const [type, x] of [
    ['touchStart', 240],
    ['touchMove', 200],
    ['touchMove', 120],
    ['touchMove', 60],
  ]) {
    await cmd('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y: 420 }] }, s);
    await sleep(20);
  }
  const mid = await ev(
    s,
    `({
    paints: window.__kzPaints || 0,
    swiping: document.documentElement.hasAttribute('data-swiping'),
    peek: !!document.querySelector('[data-swpeek]'),
    peekWrites: window.__kzPeekWrites,
    x: getComputedStyle(document.querySelector('[data-swlayer][data-tab="l"]')).transform
  })`,
  );
  assert.equal(mid.paints, before.paints, 'во время touchmove был коммит React: ' + JSON.stringify(mid));
  assert.equal(mid.swiping, true, 'жест не пометил html[data-swiping]');
  assert.equal(mid.peek, true, 'входящая страница не помечена data-swpeek');
  assert.equal(mid.peekWrites, 2, 'жест переключает видимость одного и того же слоя повторно');
  assert.notEqual(mid.x, 'none', 'слой не сдвинулся');
  await cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, s);
  await sleep(500);

  const places = await ev(s, 'window.__kzPlace || 0');
  await ev(
    s,
    `document.querySelector('[data-lq]').focus(); document.querySelector('[data-lq]').value = 'налог'; document.querySelector('[data-lq]').dispatchEvent(new Event('input', { bubbles: true }));`,
  );
  await sleep(250);
  const placesAfter = await ev(s, 'window.__kzPlace || 0');
  assert.equal(placesAfter, places, 'placeSelection вызвана при вводе в поиск');
  console.log('OK test_swipe.browser');
} finally {
  ch.kill();
  await sleep(400);
  try {
    fs.rmSync(prof, { recursive: true, force: true });
  } catch {
    /* Chrome may still release the profile. */
  }
  SITE.close();
}
