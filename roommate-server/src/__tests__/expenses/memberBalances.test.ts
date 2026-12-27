import { describe, it, expect } from "vitest";
import { calculateMemberBalances } from "@src/expenses/memberBalances";
import ExpenseDto from "@src/common/dtos/ExpenseDto";

const alice = { userId: "u1", user: { name: "Alice" } };
const bob = { userId: "u2", user: { name: "Bob" } };
const charlie = { userId: "u3", user: { name: "Charlie" } };

// Alice paid $100, split equally with Bob
const expenses = [
  {
    householdId: "h1",
    paidById: "u1",
    amount: 100,
    paidBy: { userId: "u1", name: "Alice" },
    splits: [
      { userId: "u1", shareAmount: 50, user: { userId: "u1", name: "Alice" } },
      { userId: "u2", shareAmount: 50, user: { userId: "u2", name: "Bob" } },
    ],
  },
] as unknown as ExpenseDto[];

const bobPaysAlice = (amount: number) => ({
  fromUserId: "u2",
  toUserId: "u1",
  amount,
});

describe("calculateMemberBalances", () => {
  it("should return expense balances when nothing has been settled", () => {
    expect(calculateMemberBalances([alice, bob], expenses, [])).toEqual([
      { userId: "u1", name: "Alice", balance: 50 },
      { userId: "u2", name: "Bob", balance: -50 },
    ]);
  });

  it("should clear both sides once the debt is fully settled", () => {
    const balances = calculateMemberBalances([alice, bob], expenses, [
      bobPaysAlice(50),
    ]);

    expect(balances.map((b) => b.balance)).toEqual([0, 0]);
  });

  it("should add up multiple partial settlements", () => {
    const balances = calculateMemberBalances([alice, bob], expenses, [
      bobPaysAlice(10.1),
      bobPaysAlice(20.2),
    ]);

    expect(balances.map((b) => b.balance)).toEqual([19.7, -19.7]);
  });

  it("should flip the balance when a debtor overpays", () => {
    const balances = calculateMemberBalances([alice, bob], expenses, [
      bobPaysAlice(60),
    ]);

    expect(balances.map((b) => b.balance)).toEqual([-10, 10]);
  });

  it("should include members without expenses at zero", () => {
    const balances = calculateMemberBalances([alice, bob, charlie], expenses, [
      bobPaysAlice(50),
    ]);

    expect(balances).toContainEqual({
      userId: "u3",
      name: "Charlie",
      balance: 0,
    });
  });

  it("should only return the given members", () => {
    expect(calculateMemberBalances([alice], expenses, [])).toEqual([
      { userId: "u1", name: "Alice", balance: 50 },
    ]);
  });
});
