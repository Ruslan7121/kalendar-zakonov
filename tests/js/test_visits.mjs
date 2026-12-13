import assert from 'node:assert/strict';
import { trackVisits } from '../../src/ui/visits.mjs';
const win = new EventTarget(),
  doc = new EventTarget(),
  calls = [],
  timers = new Map(),
  store = new Map();
let now = Date.parse('2026-12-12T20:59:50Z'),
  seq = 0,
  fail = true;
Object.assign(win, {
  navigator: { onLine: true },
  location: { search: '?ref=owner&ignored=1' },
  crypto,
  localStorage: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
  setTimeout: (fn, ms) => {
    timers.set(++seq, { fn, ms });
    return seq;
  },
  clearTimeout: (k) => timers.delete(k),
  fetch: async (url, init) => {
    calls.push([url, init.body]);
    return { status: fail ? 503 : 204 };
  },
});
doc.visibilityState = 'hidden';
trackVisits('https://example.org', win, doc, () => now);
const fire = async (target, name) => {
  target.dispatchEvent(new Event(name));
  await Promise.resolve();
};
assert.equal(calls.length, 0);
doc.visibilityState = 'visible';
await fire(doc, 'visibilitychange');
assert.equal(timers.size, 1);
let [timer] = timers.values();
assert.equal(timer.ms, 3000);
fail = false;
timer.fn();
await Promise.resolve();
assert.equal(timers.size, 0);
assert.equal(calls[0][0], 'https://example.org/visit?ref=owner');
assert.equal(calls[0][1], store.get('kz-vid'));
await fire(win, 'pageshow');
assert.equal(calls.length, 2);
now += 11000;
await fire(doc, 'pointerdown');
await fire(doc, 'scroll');
assert.equal(calls.length, 3);
now += 360000;
doc.visibilityState = 'hidden';
await fire(doc, 'visibilitychange');
win.navigator.onLine = false;
doc.visibilityState = 'visible';
await fire(doc, 'visibilitychange');
assert.equal(calls.length, 3);
win.navigator.onLine = true;
await fire(win, 'online');
assert.equal(calls.length, 4);
now += 360000;
await fire(win, 'pageshow');
assert.equal(calls.length, 5);
assert.equal(new Set(calls.map((x) => x[1])).size, 1);
console.log('OK visits: повтор, полночь МСК, фон, сеть, возврат, один id');
now += 86400000;
fail = true;
await fire(doc, 'visibilitychange');
for (let i = 0; i < 3; i++) {
  const [retry] = timers.values();
  retry.fn();
  await Promise.resolve();
}
assert.equal(calls.length, 9);
await fire(doc, 'scroll');
assert.equal(calls.length, 9);
now += 61000;
fail = false;
await fire(doc, 'pointerdown');
assert.equal(calls.length, 10);
