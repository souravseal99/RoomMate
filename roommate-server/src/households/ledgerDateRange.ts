/** Optional inclusive calendar dates in UTC, shared by CSV and JSON exports. */
export interface LedgerDateRange {
  startDate?: string;
  endDate?: string;
}

export function isLedgerDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + "T00:00:00.000Z");
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    !value.startsWith("0000")
  );
}

export function ledgerTimestampFilter(range: LedgerDateRange) {
  const filter: { gte?: Date; lt?: Date } = {};
  if (range.startDate) {
    filter.gte = new Date(range.startDate + "T00:00:00.000Z");
  }
  if (range.endDate) {
    // The next midnight is exclusive, so every timestamp on endDate is included.
    const end = new Date(range.endDate + "T00:00:00.000Z");
    end.setUTCDate(end.getUTCDate() + 1);
    filter.lt = end;
  }
  return Object.keys(filter).length ? filter : undefined;
}

export function ledgerRangeSuffix(range: LedgerDateRange) {
  return range.startDate || range.endDate
    ? `-${range.startDate || "beginning"}_to_${range.endDate || "latest"}`
    : "";
}
