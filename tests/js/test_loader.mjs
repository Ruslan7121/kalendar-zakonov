import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { preloadScript } from '../../web/preload.mjs';
import { buildData, loadSite, need } from './load_site.mjs';

const script = preloadScript({
  DAYS: ['02.01.2025'],
  file: { core: 'core', '01.2025': 'full', 'v:01.2025': 'lite' },
});
function requests(search, hash = '') {
  const urls = [];
  runInNewContext(script, {
    location: { search, hash },
    URLSearchParams,
    document: { createElement: () => ({}), head: { appendChild: (link) => urls.push(link.href) } },
  });
  return urls;
}
assert.deepEqual(requests(''), ['data/core']);
assert.deepEqual(requests('?tab=i'), ['data/core', 'data/lite']);
assert.deepEqual(requests('', '#tgWebAppStartParam=itogi'), ['data/core', 'data/lite']);
assert.deepEqual(requests('?tab=i&org=gov'), ['data/core', 'data/full']);
assert.deepEqual(requests('?tab=c', '#tab=i'), ['data/core', 'data/full']);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gd-loader-'));
const originalFetch = globalThis.fetch;
try {
  const dataDir = buildData(dir);
  const { G } = await loadSite({ dataDir, names: [], fail: ['10.2026'] });
  window.requestIdleCallback = () => {}; // исключаем фоновую загрузку соседнего месяца
  await need(G, ['10.2026']);
  assert.match(G.err['10.2026'], /404/);
  await need(G, ['v:10.2026']);
  assert.ok(G.has('v:10.2026'));
  assert.match(G.err['10.2026'], /404/, 'лёгкий файл не восстановил документы');

  const goodFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ DATA: { '01.11.2026': 'испорчено' }, ORG: {} }) });
  await need(G, ['11.2026']);
  assert.match(G.err['11.2026'], /ORG/);
  assert.ok(!G.has('11.2026'));
  assert.equal(G.S.DATA['01.11.2026'], undefined);
  for (const body of [{ unrelated: 1 }, { ORG: [] }, { ORG: [{ d: '31.02.2026' }] }]) {
    globalThis.fetch = async () => ({ ok: true, json: async () => body });
    G.retry(['11.2026']);
    await need(G, ['11.2026']);
    assert.ok(!G.has('11.2026'));
    assert.match(G.err['11.2026'], /повреждён/);
    assert.equal(G.S.DATA['01.11.2026'], undefined);
  }
  let tries = 0;
  globalThis.fetch = async (...args) => (++tries === 1 ? { ok: false, status: 503 } : goodFetch(...args));
  G.retry(['11.2026']);
  await need(G, ['11.2026']);
  assert.ok(G.has('11.2026'));
  assert.equal(tries, 2);
  assert.equal(G.err['11.2026'], undefined);
  let calls = 0;
  const first = { u: 'a', o: 'gd', t: 'Заголовок', d: '01.01.2025' };
  let payload = { items: [first] };
  globalThis.fetch = async () => {
    calls++;
    return { ok: true, json: async () => payload };
  };
  await Promise.all([G.pollLive(), G.pollLive()]);
  assert.equal(calls, 1);
  await new Promise((resolve) => setTimeout(resolve, 0)); // первая отрисовка
  assert.equal(G.live.fresh.size, 0);
  let updates = 0;
  G.sub(() => updates++);
  const poll = async () => {
    await G.pollLive();
    await new Promise((resolve) => setTimeout(resolve, 5));
  };
  await poll();
  assert.equal(updates, 0);
  payload = { items: [{ ...first, t: 'Уточнение' }] };
  await poll();
  assert.equal(updates, 1);
  assert.equal(G.live.fresh.size, 0);
  payload = { items: [first, { ...first, u: 'b' }] };
  await poll();
  assert.deepEqual([...G.live.fresh], ['b']);
  payload = { items: [{ ...first, tm: 123 }] };
  await poll();
  assert.equal(G.live.items.length, 2);
  payload = {};
  await poll();
  assert.equal(G.live.items.length, 2);
  payload = { items: [first, first] };
  await poll();
  assert.equal(G.live.items.length, 1);
  assert.equal(G.live.fresh.size, 0);
  const news = { ...first, u: 'https://www.duma.gov.ru/news/123/' };
  const equivalent = { ...news, u: 'http://duma.gov.ru/news/123' };
  payload = { items: [news, equivalent] };
  await poll();
  assert.equal(G.live.items.length, 1);
  assert.deepEqual([...G.live.fresh], [news.u]);
  payload = { items: [equivalent] };
  await poll();
  assert.deepEqual([...G.live.fresh], [equivalent.u]);
  G.ackLive();
  payload = { items: [news] };
  await poll();
  assert.equal(G.live.fresh.size, 0);
} finally {
  globalThis.fetch = originalFetch;
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log('OK test_loader');
