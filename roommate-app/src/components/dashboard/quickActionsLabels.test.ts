import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { splitLabel, settleLabel } from '@/components/dashboard/quickActionsLabels';

describe('splitLabel', () => {
  // A household of one (or an empty one) has nobody to split with,
  // so the subtitle must say the expense is personal.
  it('is a personal expense for a one-person household', () => {
    assert.equal(splitLabel(1), 'Personal expense');
    assert.equal(splitLabel(0), 'Personal expense');
  });

  // Bad counts must never leak into the UI: NaN falls back to personal
  // and a fractional count is floored to whole people.
  it('falls back to personal for a non-finite or fractional count', () => {
    assert.equal(splitLabel(Number.NaN), 'Personal expense');
    assert.equal(splitLabel(2.9), 'Split 2 ways');
  });

  // The subtitle is dynamic: it names the real household size instead
  // of a hardcoded number.
  it('reflects the actual household size', () => {
    assert.equal(splitLabel(2), 'Split 2 ways');
    assert.equal(splitLabel(6), 'Split 6 ways');
  });
});

describe('settleLabel', () => {
  // When the user is the debtor, the subtitle shows the amount they
  // owe, formatted to cents.
  it('shows what the user owes', () => {
    assert.equal(settleLabel(15, true), '$15.00 owed');
  });

  // When the user is owed money instead, the same amount is shown as
  // money to receive, not money owed.
  it('shows what the user is owed', () => {
    assert.equal(settleLabel(15, false), '$15.00 to receive');
  });

  // Non-finite or sub-cent amounts would render as "$NaN owed" /
  // "$0.00 owed", so they must read as settled up.
  it('shows settled up for non-finite and sub-cent amounts', () => {
    assert.equal(settleLabel(Number.NaN, true), 'All settled up ✨');
    assert.equal(settleLabel(0.001, false), 'All settled up ✨');
  });

  // A zero balance is settled up regardless of which direction the
  // (non-existent) debt would flow.
  it('shows settled up at zero, either way', () => {
    assert.equal(settleLabel(0, true), 'All settled up ✨');
    assert.equal(settleLabel(0, false), 'All settled up ✨');
  });
});
