import assert from 'node:assert/strict';
import { loadCanvas } from './load_canvas.mjs';

const { DATA, SHORT, createVoteIndex, selectedVote } = await loadCanvas([
  'DATA',
  'SHORT',
  'createVoteIndex',
  'selectedVote',
]);
const index = createVoteIndex(SHORT);
let count = 0;
for (const raw of Object.values(DATA)) {
  const votes = index.parse(raw);
  assert.equal(votes, index.parse(raw), 'Повторное чтение не должно заново разбирать день');
  const rows = raw ? raw.split('\n') : [];
  assert.equal(votes.length, rows.length);
  for (const [i, row] of rows.entries()) {
    const [id, doc, full, reading, result, total] = row.split('|');
    const vote = index.byId(raw, id);
    assert.equal(vote, votes[i]);
    assert.equal(vote.doc, doc);
    assert.equal(vote.q, SHORT[id] || full);
    assert.equal(vote.reading, reading);
    assert.equal(vote.ok, result === '1');
    assert.deepEqual(vote.total, total.split('/').map(Number));
    assert.deepEqual(
      index.byBill(raw, doc),
      votes.filter((v) => v.doc === doc),
    );
    count++;
  }
}
assert.ok(count > 0);

const titles = {};
const cache = createVoteIndex(titles);
const first = '1|42-8|Проект|1-е|1|1/0/0/0';
const second = '2|42-8|Поправки|таб. поправок|0|0/1/0/0';
const day = [first, second].join('\n');
assert.equal(cache.byId(first, '2'), undefined);
assert.equal(cache.byId(day, '2').q, 'Поправки');
const group = cache.byBill(day, '42-8');
assert.equal(selectedVote(group).id, '1');
assert.equal(selectedVote(group, '2').id, '2');
assert.equal(selectedVote(group, 'нет').id, '1');
assert.equal(selectedVote(cache.byBill(second, '42-8')).id, '2');
assert.equal(selectedVote(cache.byBill('', '42-8')), undefined);
titles['1'] = 'Новое название';
cache.clear();
assert.equal(cache.byId(day, '1').q, titles['1']);
console.log('OK test_vote_index', count);
