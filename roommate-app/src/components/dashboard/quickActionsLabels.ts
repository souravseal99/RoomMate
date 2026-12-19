/** Subtitle for the Log Expense quick action, from the household size. */
export function splitLabel(memberCount: number): string {
  const count = Number.isFinite(memberCount) ? Math.floor(memberCount) : 1;
  return count <= 1 ? 'Personal expense' : `Split ${count} ways`;
}

/**
 * Subtitle for the Settle Balance quick action. `debtAmount` is the
 * unsigned amount of the top settlement; `isUserDebtor` says which way
 * it flows (true when the current user owes it).
 */
export function settleLabel(debtAmount: number, isUserDebtor: boolean): string {
  // Non-finite or sub-cent amounts would render as "$NaN owed" / "$0.00 owed".
  if (!Number.isFinite(debtAmount) || debtAmount < 0.005) return 'All settled up ✨';
  return isUserDebtor ? `$${debtAmount.toFixed(2)} owed` : `$${debtAmount.toFixed(2)} to receive`;
}
