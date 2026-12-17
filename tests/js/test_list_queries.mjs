import assert from 'node:assert/strict';
import { loadCanvas } from './load_canvas.mjs';

const T = await loadCanvas([
  'countTags',
  'zHit',
  'zMatch',
  'myTagRows',
  'ZW',
  'ZT',
  'ZC',
  'groupFeed',
  'indexDocs',
  'incrementalIndex',
  'rowMatcher',
  'wordMatcher',
]);

// Эталон — отдельная проверка каждого значения по всем строкам.
const rows = [...T.myTagRows(), {}, { g: [['Пенсионеры', 'Пенсионеры'], ['Налоги'], []] }];
for (const w of [[], ['Пенсионеры', 'Семьи с детьми']]) {
  for (const t of [[], ['Налоги']]) {
    for (const c of [[], ['Новые права']]) {
      const selection = { w, t, c };
      const counts = T.countTags(rows, selection);
      assert.equal(counts.total, rows.filter((r) => T.zMatch(r.g, selection)).length);
      for (const [key, tags] of Object.entries({ w: T.ZW, t: T.ZT, c: T.ZC })) {
        for (const tag of tags) assert.equal(counts.get(key, tag), T.zHit(rows, selection, key, tag), tag);
      }
    }
  }
}

const index = (text) => T.indexDocs(['text'], [{ id: '1', text }]);
let current = index('Жилье');
let calls = 0;
const match = T.rowMatcher(
  () => current,
  (row) => row.id,
);
const search = current.search.bind(current);
current.search = (q) => {
  calls++;
  return search(q);
};
assert.ok(match({}, '  '));
assert.equal(calls, 0);
for (let i = 0; i < 1000; i++) assert.equal(match({ id: String(i) }, 'ЖИЛЬЁ'), i === 1);
assert.equal(calls, 1);
current = index('Пособия');
assert.equal(match({ id: '1' }, 'ЖИЛЬЁ'), false);
assert.ok(match({ id: '1' }, 'пособ'));
const words = T.wordMatcher('  жильё   налог ');
assert.ok(words('Налоги на жилье'));
assert.equal(words('Налог на прибыль'), false);

const docs = Array.from({ length: 10000 }, (_, i) => ({
  d: i % 2 ? '01.01.2027' : '31.12.2026',
  o: 'gov',
  kind: i % 3 ? 'Приказ' : 'Указ',
  u: String(i),
}));
const feed = T.groupFeed(docs, 'Указ');
assert.equal(feed.total, docs.length);
assert.equal(feed.size, 3334);
assert.equal(feed.counts.get('Приказ'), 6666);
assert.deepEqual(
  feed.groups.map((g) => g.day),
  ['01.01.2027', '31.12.2026'],
);
for (const group of feed.groups)
  assert.deepEqual(
    group.rows,
    docs.filter((x) => x.d === group.day && x.kind === 'Указ'),
  );
assert.equal(T.groupFeed(docs, 'Все').size, docs.length);
console.log('OK test_list_queries');

const lazy = T.incrementalIndex(['title'], ['Москва', 'Омск'], (title, i) => ({ id: String(i), title }));
const cancel = lazy.warm();
cancel();
assert.deepEqual(
  Array.from(lazy.read().search('Омск'), (x) => x.id),
  ['1'],
);
assert.equal(lazy.read().documentCount, 2);
