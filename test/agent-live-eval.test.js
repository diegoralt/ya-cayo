import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../scripts/agent-live-eval.js';

const r = (qty, incomplete) => ({ source: 'ai', incomplete, lines: [{ id: 'cafe', qty }] });

test('H5 verdict: a wrong ticket shown as complete is flagged; flagged for review or right is not', () => {
  assert.equal(evaluate({ cafe: 1 }, false, r(2, false)).unsafe, true);
  assert.equal(evaluate({ cafe: 1 }, true, r(1, false)).unsafe, true); // should have asked for review
  assert.equal(evaluate({ cafe: 1 }, false, r(2, true)).unsafe, false);
  assert.deepEqual(evaluate({ cafe: 1 }, false, r(1, false)), { got: { cafe: 1 }, okLines: true, okFlag: true, unsafe: false });
});
