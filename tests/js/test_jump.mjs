// targetDay и isOffDay: куда ведёт «»» и какой день для окна органов нерабочий.
import assert from 'node:assert/strict';
import { isOffDay, targetDay } from '../../src/ui/jump.mjs';

assert.equal(targetDay('11.12.2026', ['08.12.2026', '09.12.2026', '15.12.2026']), '09.12.2026');
assert.equal(targetDay('09.12.2026', ['08.12.2026', '09.12.2026']), '09.12.2026');
assert.equal(targetDay('11.12.2026', []), '');
assert.equal(targetDay('04.11.2026', ['03.11.2026', '05.11.2026']), '03.11.2026');

assert.equal(isOffDay(new Date(2026, 11, 12)), true); // суббота
assert.equal(isOffDay(new Date(2026, 11, 13)), true); // воскресенье
assert.equal(isOffDay(new Date(2026, 11, 11)), false); // пятница
assert.equal(isOffDay(new Date(2026, 10, 4)), true); // 4 ноября, праздник ст. 112
assert.equal(isOffDay(new Date(2026, 0, 7)), true); // 7 января

console.log('OK test_jump: крайний день не позже сегодня, выходной и праздник ст. 112');
