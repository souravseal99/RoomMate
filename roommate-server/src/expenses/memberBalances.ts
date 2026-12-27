import ExpenseDto from "@src/common/dtos/ExpenseDto";
import calculateBalance, { BalanceEntry } from "@src/expenses/calculateBalance";

export interface BalanceMember {
  userId: string;
  user: { name: string };
}

interface RecordedSettlement {
  fromUserId: string;
  toUserId: string;
  amount: number;
}

/**
 * Net balance of every given member, including those at $0, after recorded
 * settlements. Negative = owes money, positive = is owed money.
 *
 * Use this instead of `calculateBalance` when deciding whether someone still
 * owes money: `calculateBalance` only looks at expenses, so it reports debts
 * that have already been paid off.
 */
export function calculateMemberBalances(
  members: BalanceMember[],
  expenses: ExpenseDto[],
  settlements: RecordedSettlement[],
): BalanceEntry[] {
  const expenseBalances = new Map(
    calculateBalance(expenses).map((b) => [b.userId, b.balance]),
  );

  const memberBalances = members.map((member) => ({
    userId: member.userId,
    name: member.user.name,
    balance: expenseBalances.get(member.userId) ?? 0,
  }));

  if (settlements.length === 0) return memberBalances;

  const adjustments = new Map<string, number>();
  const adjust = (userId: string, amount: number) =>
    adjustments.set(userId, (adjustments.get(userId) ?? 0) + amount);

  settlements.forEach(({ fromUserId, toUserId, amount }) => {
    adjust(fromUserId, amount); // paid, so they owe less
    adjust(toUserId, -amount); // received, so they are owed less
  });

  return memberBalances.map((entry) => ({
    ...entry,
    balance:
      Math.round((entry.balance + (adjustments.get(entry.userId) ?? 0)) * 100) /
      100,
  }));
}
