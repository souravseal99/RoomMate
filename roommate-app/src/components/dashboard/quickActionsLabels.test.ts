import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { splitLabel, settleLabel } from './quickActionsLabels.ts';

describe('splitLabel', () => {
  it('is a personal expense for a one-person household', () => {
    assert.equal(splitLabel(1), 'Personal expense');
    assert.equal(splitLabel(0), 'Personal expense');
  });

  it('falls back to personal for a non-finite or fractional count', () => {
    assert.equal(splitLabel(Number.NaN), 'Personal expense');
    assert.equal(splitLabel(2.9), 'Split 2 ways');
  });

  it('reflects the actual household size', () => {
    assert.equal(splitLabel(2), 'Split 2 ways');
    assert.equal(splitLabel(6), 'Split 6 ways');
  });
});

describe('settleLabel', () => {
  it('shows what the user owes', () => {
    assert.equal(settleLabel(15, true), '$15.00 owed');
  });

  it('shows what the user is owed', () => {
    assert.equal(settleLabel(15, false), '$15.00 to receive');
  });

  it('shows settled up for non-finite and sub-cent amounts', () => {
    assert.equal(settleLabel(Number.NaN, true), 'All settled up ✨');
    assert.equal(settleLabel(0.001, false), 'All settled up ✨');
  });

  it('shows settled up at zero, either way', () => {
    assert.equal(settleLabel(0, true), 'All settled up ✨');
    assert.equal(settleLabel(0, false), 'All settled up ✨');
  });
});
