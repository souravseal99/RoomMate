import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { customRangeError, ledgerRangeSuffix, resolveLedgerRange } from './ledgerDateRange.ts';

const january = new Date('2027-01-02T00:30:00Z');
describe('Ledger export date presets', () => {
  it('uses UTC dates and rolls back across the year boundary', () => {
    assert.deepEqual(resolveLedgerRange('this-month', '', '', january), {
      startDate: '2027-01-01',
      endDate: '2027-01-31',
    });
    assert.deepEqual(resolveLedgerRange('last-month', '', '', january), {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    assert.deepEqual(resolveLedgerRange('year-to-date', '', '', january), {
      startDate: '2027-01-01',
      endDate: '2027-01-02',
    });
  });

  it('handles leap years', () => {
    assert.deepEqual(resolveLedgerRange('last-month', '', '', new Date('2024-03-01T00:00:00Z')), {
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
  });

  it('omits range params for All Time, even with previously entered custom dates', () => {
    assert.deepEqual(resolveLedgerRange('all', '2026-01-01', '2026-12-31'), {});
    assert.equal(ledgerRangeSuffix({}), '');
  });

  it('validates custom dates including same-day intervals and impossible calendar dates', () => {
    assert.equal(customRangeError('2024-02-29', '2024-02-29'), undefined);
    assert.ok(customRangeError('', '2024-02-29'));
    assert.ok(customRangeError('2026-02-29', '2026-03-01'));
    assert.ok(customRangeError('2026-12-02', '2026-12-01'));
    assert.throws(() => resolveLedgerRange('custom', '2026-12-02', '2026-12-01'));
    const range = resolveLedgerRange('custom', '2026-12-01', '2026-12-31');
    assert.deepEqual(range, { startDate: '2026-12-01', endDate: '2026-12-31' });
    assert.equal(ledgerRangeSuffix(range), '-2026-12-01_to_2026-12-31');
  });
});
