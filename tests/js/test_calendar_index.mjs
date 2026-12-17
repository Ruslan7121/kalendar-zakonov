import assert from 'node:assert/strict';
import path from 'node:path';
import { loadCanvas, ROOT } from './load_canvas.mjs';

const { indexCalendarDays, memoizeMonthEvents } = await loadCanvas(
  ['indexCalendarDays', 'memoizeMonthEvents'],
  path.join(ROOT, 'src/pages/agencies/calendar-index.ts'),
);
const plenary = [
  { d: 'a', id: 1 },
  { d: 'a', id: 2 },
  { d: 'b', id: 3 },
];
const government = [
  ['b', 1],
  ['b', 2],
];
const organs = [
  { d: 'a', published: true, missing: true, id: 1 },
  { d: 'a', published: true, id: 2 },
  { d: 'b', missing: true, id: 3 },
  { d: 'b', published: false, id: 4 },
];
const index = indexCalendarDays(
  plenary,
  government,
  organs,
  (row) => row[0],
  (row) => !!row.published,
  (row) => !!row.missing,
);
assert.equal(index.plenaryByDay.a, plenary[1]);
assert.equal(index.governmentByDay.b, government[1]);
assert.deepEqual(index.publishedByDay, { a: [organs[0], organs[1]] });
assert.deepEqual(index.missingTextByDay, { b: [organs[2]] });
assert.equal(organs.length, 4);
let calls = 0;
const memo = memoizeMonthEvents((month) => {
  calls++;
  return month === 'a' ? [1, 2] : [];
});
assert.equal(memo('a'), memo('a'));
assert.equal(memo('b'), memo('b'));
assert.equal(calls, 2);
const fresh = memoizeMonthEvents(() => [3]);
assert.deepEqual(fresh('a'), [3], 'new data or filters must use a fresh cache');
console.log('OK calendar index: day grouping, precedence, monthly cache and invalidation');

// Check against the complete current archive and the pre-refactor rules.
const T = await loadCanvas(['CAL', 'ORG', 'orgPub', 'orgNoText', 'indexCalendarDays']);
const referencePublished = {};
const referenceMissing = {};
for (const row of T.ORG) {
  if (T.orgPub(row)) (referencePublished[row.d] ||= []).push(row);
  else if (T.orgNoText(row)) (referenceMissing[row.d] ||= []).push(row);
}
const full = T.indexCalendarDays(T.CAL.p, T.CAL.g, T.ORG, (row) => row[0], T.orgPub, T.orgNoText);
assert.deepEqual(full.plenaryByDay, Object.fromEntries(T.CAL.p.map((row) => [row.d, row])));
assert.deepEqual(full.governmentByDay, Object.fromEntries(T.CAL.g.map((row) => [row[0], row])));
assert.deepEqual(full.publishedByDay, referencePublished);
assert.deepEqual(full.missingTextByDay, referenceMissing);
console.log('OK calendar index: archive unchanged, documents=' + T.ORG.length);
