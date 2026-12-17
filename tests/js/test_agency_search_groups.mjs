import assert from 'node:assert/strict';
import path from 'node:path';
import { loadCanvas, ROOT } from './load_canvas.mjs';

const { visibleGroups, groupSearchResults } = await loadCanvas(
  ['visibleGroups', 'groupSearchResults'],
  path.join(ROOT, 'src/pages/agencies/search-results.tsx'),
);
const groups = [
  {
    month: '12.2026',
    events: [
      { event: 'a', count: 40 },
      { event: 'b', count: 30 },
    ],
  },
  {
    month: '11.2026',
    events: [
      { event: 'c', count: 0 },
      { event: 'd', count: 100 },
    ],
  },
  { month: '10.2026', events: [{ event: 'e', count: 2 }] },
];
const flatten = (page) => page.visible.flatMap((g) => g.events);
assert.deepEqual(flatten(visibleGroups(groups, 48)), ['a', 'b']);
assert.equal(visibleGroups(groups, 48).used, 70);
assert.deepEqual(flatten(visibleGroups(groups, 118)), ['a', 'b', 'c', 'd']);
assert.deepEqual(flatten(visibleGroups(groups, 220)), ['a', 'b', 'c', 'd', 'e']);
assert.deepEqual(visibleGroups([], 48), { visible: [], used: 0 });
assert.deepEqual(flatten(visibleGroups([{ month: '1', events: [{ event: 'large', count: 300 }] }], 48)), ['large']);
console.log('OK agency search: batches retain complete events, order and zero-count headings');

const months = ['12.2026', '11.2026', '10.2026', '09.2026'];
const actual = groupSearchResults(
  months,
  (month) => (groups.find((g) => g.month === month)?.events || []).map(({ event, count }) => ({ event, count })),
  (row) => row.event !== 'b',
  (row) => row.count,
);
assert.equal(actual.total, 142);
assert.deepEqual(
  actual.groups.map((g) => g.month),
  months.slice(0, 3),
);
assert.deepEqual(
  actual.groups.flatMap((g) => g.events.map(({ event }) => event.event)),
  ['a', 'c', 'd', 'e'],
);
