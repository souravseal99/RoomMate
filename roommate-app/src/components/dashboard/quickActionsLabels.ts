/** Subtitle for the Log Expense quick action, from the household size. */
export function splitLabel(memberCount: number): string {
  return memberCount <= 1 ? 'Personal expense' : `Split ${memberCount} ways`;
}

/**
 * Subtitle for the Settle Balance quick action. `debtAmount` is the
 * unsigned amount of the top settlement; `isUserDebtor` says which way
 * it flows (true when the current user owes it).
 */
export function settleLabel(debtAmount: number, isUserDebtor: boolean): string {
  if (debtAmount <= 0) return 'All settled up ✨';
  return isUserDebtor ? `$${debtAmount.toFixed(2)} owed` : `$${debtAmount.toFixed(2)} to receive`;
}
