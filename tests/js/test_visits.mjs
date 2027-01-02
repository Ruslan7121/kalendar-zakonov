import assert from 'node:assert/strict';
import { trackVisits } from '../../src/ui/visits.mjs';
class Surface {
  listeners = new Map();
  addEventListener(name, fn) {
    this.listeners.set(name, [...(this.listeners.get(name) || []), fn]);
  }
  fire(name, isTrusted = true) {
    for (const fn of this.listeners.get(name) || []) fn({ type: name, isTrusted });
  }
}
const win = new Surface(),
  doc = new Surface(),
  calls = [],
  timers = new Map(),
  store = new Map();
const flush = () => new Promise((resolve) => setImmediate(resolve));
let now = Date.parse('2026-12-12T20:59:45Z'),
  seq = 0,
  fail = false,
  rejectTicket = 0,
  rejectConfirm = 0;
Object.assign(win, {
  navigator: { onLine: true },
  location: { search: '?ref=owner' },
  crypto,
  localStorage: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
  setTimeout: (fn, ms) => {
    timers.set(++seq, { fn, ms });
    return seq;
  },
  clearTimeout: (k) => timers.delete(k),
  fetch: async (url, init) => {
    calls.push([url, init.body]);
    if (fail) return { ok: false, status: 503 };
    const rejection = url.endsWith('/visit-ticket') ? rejectTicket : rejectConfirm;
    if (rejection) return { ok: false, status: rejection };
    return url.endsWith('/visit-ticket')
      ? { ok: true, status: 200, text: async () => 'ticket' }
      : { ok: true, status: 204, json: async () => ({ status: 'returning' }) };
  },
});
doc.visibilityState = 'visible';
trackVisits('https://example.org', win, doc, () => now);
await flush();
assert.equal(calls.length, 0, 'загрузка страницы не считается');
doc.fire('pointerdown', false);
doc.fire('scroll', true);
win.fire('pageshow');
await flush();
assert.equal(calls.length, 0, 'скрипт и фон не считаются');
const tick = async (ms) => {
  const e = [...timers.entries()].find(([, v]) => v.ms === ms);
  assert.ok(e, 'нет таймера ' + ms);
  timers.delete(e[0]);
  now += ms;
  e[1].fn();
  await flush();
};
doc.fire('pointerdown');
await flush();
assert.equal(calls[0][0], 'https://example.org/visit-ticket');
const id = store.get('kz-vid');
assert.equal(calls[0][1], id);
await tick(4000);
assert.deepEqual(calls[1], ['https://example.org/visit-verified?ref=owner', id + ' ticket']);
doc.fire('keydown');
win.fire('pageshow');
await flush();
assert.equal(calls.length, 2);
now += 12000; // new Moscow day; background event does not count
win.fire('pageshow');
await flush();
assert.equal(calls.length, 2);
doc.fire('touchstart');
await flush();
doc.visibilityState = 'hidden';
doc.fire('visibilitychange');
await flush();
assert.equal(timers.size, 0, 'скрытое окно не подтверждается');
doc.visibilityState = 'visible';
doc.fire('visibilitychange');
await flush();
await tick(4000);
assert.equal(calls.length, 5);
assert.equal(calls.at(-1)[1], id + ' ticket');
now += 86400000;
fail = true;
doc.fire('wheel');
await flush();
await tick(3000);
fail = false;
await tick(15000);
await tick(4000);
assert.equal(calls.at(-1)[1], id + ' ticket');
// A rejection must not suppress the entire day, and a rate limit must not be counted as success.
now += 86400000;
rejectTicket = 403;
doc.fire('click');
await flush();
assert.equal(JSON.parse(store.get('kz-visit-result')).status, 'HTTP 403');
rejectTicket = 0;
await tick(3000);
rejectConfirm = 429;
await tick(4000);
assert.equal(JSON.parse(store.get('kz-visit-result')).status, 'HTTP 429');
const blocked = calls.length;
doc.fire('click');
await flush();
assert.equal(calls.length, blocked, 'не обходим ограничение сети');
now += 60000;
rejectConfirm = 0;
doc.fire('click');
await flush();
await tick(4000);
assert.equal(JSON.parse(store.get('kz-visit-result')).status, '204');
const before = calls.length;
win.navigator.webdriver = true;
trackVisits('https://example.org', win, new Surface(), () => now);
assert.equal(calls.length, before);
win.navigator.webdriver = false;
win.location.search = '?noanalytics=1';
const skip = new Surface();
trackVisits('https://example.org', win, skip, () => now);
skip.fire('pointerdown');
assert.equal(calls.length, before);
// Проверка статуса не записывает визит, до взаимодействия с календарём.
win.location = new URL('https://example.org/?checkvisit=1&tab=l');
win.history = {
  replaceState: (_s, _t, url) => {
    win.location = url;
  },
};
const panel = { style: {}, append() {}, showModal() {}, remove() {} };
const statusDoc = Object.assign(new Surface(), {
  visibilityState: 'visible',
  body: { append() {} },
  createElement(tag) {
    return tag === 'dialog' ? panel : { style: {} };
  },
});
trackVisits('https://example.org', win, statusDoc, () => now);
await flush();
assert.equal(calls.at(-1)[0], 'https://example.org/visit-status-v2');
panel.onclose();
await flush();
assert.equal(win.location.search, '?tab=l');
assert.equal(calls.at(-1)[0], 'https://example.org/visit-status-v2');
statusDoc.fire('pointerdown');
await flush();
assert.equal(calls.at(-1)[0], 'https://example.org/visit-ticket');
console.log(
  'OK visits: только доверенное взаимодействие, ожидание, повтор, полночь МСК, фон, сеть, один id, диагностика без записи',
);
