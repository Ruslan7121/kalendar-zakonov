// Gesture decisions stay pure: a touchmove must be able to choose a neighbor and a commit without React.
import assert from 'node:assert/strict';
import { neighborKey, neighborsOf, shouldCommitSwipe, settleMs, TAB_ORDER } from '../../src/ui/swipe-motion.mjs';

assert.deepEqual(TAB_ORDER, ['l', 'i', 'c', 'd']);
assert.deepEqual(neighborsOf('l'), ['i']);
assert.deepEqual(neighborsOf('i'), ['l', 'c']);
assert.deepEqual(neighborsOf('d'), ['c']);
assert.equal(neighborKey(TAB_ORDER, 'l', -40), 'i');
assert.equal(neighborKey(TAB_ORDER, 'l', 40), null);
assert.equal(neighborKey(TAB_ORDER, 'c', 20), 'i');
assert.equal(neighborKey(TAB_ORDER, 'c', -20), 'd');
assert.equal(neighborKey(TAB_ORDER, 'i', 0), null);

assert.equal(shouldCommitSwipe(20, 0, 390), false);
assert.equal(shouldCommitSwipe(111, 0, 390), true);
assert.equal(shouldCommitSwipe(100, 0, 200), true);
assert.equal(shouldCommitSwipe(40, 0.5, 390), true);
assert.equal(shouldCommitSwipe(40, -0.5, 390), false);
assert.equal(shouldCommitSwipe(-40, -0.5, 390), true);
assert.equal(settleMs(0, 390), 320);
assert.equal(settleMs(390, 390), 160);
assert.equal(settleMs(195, 390), 160);

console.log('OK test_swipe_motion');
