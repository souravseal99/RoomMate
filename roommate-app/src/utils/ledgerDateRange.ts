export type LedgerExportPreset = 'all' | 'this-month' | 'last-month' | 'year-to-date' | 'custom';

export interface LedgerDateRange {
  startDate?: string;
  endDate?: string;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && dateKey(date) === value;
}

export function customRangeError(startDate: string, endDate: string): string | undefined {
  if (!startDate || !endDate) return 'Choose both a start date and an end date.';
  if (!isCalendarDate(startDate) || !isCalendarDate(endDate)) return 'Enter valid calendar dates.';
  if (startDate > endDate) return 'Start date must not be after end date.';
}

export function resolveLedgerRange(
  preset: LedgerExportPreset,
  startDate: string,
  endDate: string,
  now = new Date()
): LedgerDateRange {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  switch (preset) {
    case 'this-month':
      return {
        startDate: dateKey(new Date(Date.UTC(year, month, 1))),
        endDate: dateKey(new Date(Date.UTC(year, month + 1, 0))),
      };
    case 'last-month':
      return {
        startDate: dateKey(new Date(Date.UTC(year, month - 1, 1))),
        endDate: dateKey(new Date(Date.UTC(year, month, 0))),
      };
    case 'year-to-date':
      return {
        startDate: dateKey(new Date(Date.UTC(year, 0, 1))),
        endDate: dateKey(now),
      };
    case 'custom': {
      const error = customRangeError(startDate, endDate);
      if (error) throw new Error(error);
      return { startDate, endDate };
    }
    default:
      return {};
  }
}

export function ledgerRangeSuffix(range: LedgerDateRange): string {
  return range.startDate || range.endDate
    ? `-${range.startDate || 'beginning'}_to_${range.endDate || 'latest'}`
    : '';
}
