import assert from 'node:assert/strict';
import { referenceMatcher } from '../../pipeline/merge/references.mjs';
import { isOfficialActUrl, isOfficialSource } from '../../src/ui/sources.mjs';
const keys = ['136156', '36156', '136', '1-8', '11-8', '11', '№ 11', '123-9', '123-9'];
const match = referenceMatcher(keys);
for (const text of ['', '136156', '№ 11-8', '123-90', '11-8 11-8', 'нет совпадений']) {
  assert.deepEqual(match(text), new Set(keys.filter((k) => text.includes(k))));
}
assert.equal(isOfficialActUrl('https://publication.pravo.gov.ru/document/123?test=1'), true);
assert.equal(isOfficialActUrl('http://kremlin.ru/acts/bank/123'), true);
assert.equal(isOfficialActUrl('https://example.com/kremlin.ru/acts/bank/123'), false);
assert.equal(isOfficialSource('https://www.cbr.ru/'), true);
assert.equal(isOfficialSource('нет ссылки'), false);
console.log('OK test_references');
