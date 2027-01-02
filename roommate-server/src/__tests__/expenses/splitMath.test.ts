import { describe, it, expect } from 'vitest';
import calculateBalance, {
  calculateSettlements,
  splitAmountEvenly,
  BalanceEntry,
} from '@src/expenses/calculateBalance';
import ExpenseDto from '@src/common/dtos/ExpenseDto';
import { User } from '@generated/prisma/client';

describe('calculateBalance', () => {
  describe('Balance conservation (critical!)', () => {
    it('should ensure total balance always equals zero', () => {
      const expenses: ExpenseDto[] = [
        {
          householdId: 'house1',
          paidById: 'user1',
          amount: 1500,
          paidBy: {
            userId: 'user1',
            name: 'Alice',
            email: 'alice@example.com',
            password: 'hash',
          },
          splits: [
            {
              expenseId: 'exp1',
              userId: 'user1',
              shareAmount: 500,
              user: {
                userId: 'user1',
                name: 'Alice',
                email: 'alice@example.com',
                password: 'hash',
              } as User,
            },
            {
              expenseId: 'exp1',
              userId: 'user2',
              shareAmount: 500,
              user: {
                userId: 'user2',
                name: 'Bob',
                email: 'bob@example.com',
                password: 'hash',
              } as User,
            },
            {
              expenseId: 'exp1',
              userId: 'user3',
              shareAmount: 500,
              user: {
                userId: 'user3',
                name: 'Charlie',
                email: 'charlie@example.com',
                password: 'hash',
              } as User,
            },
          ],
        },
        {
          householdId: 'house1',
          paidById: 'user2',
          amount: 300,
          paidBy: {
            userId: 'user2',
            name: 'Bob',
            email: 'bob@example.com',
            password: 'hash',
          },
          splits: [
            {
              expenseId: 'exp2',
              userId: 'user1',
              shareAmount: 100,
              user: {
                userId: 'user1',
                name: 'Alice',
                email: 'alice@example.com',
                password: 'hash',
              } as User,
            },
            {
              expenseId: 'exp2',
              userId: 'user2',
              shareAmount: 100,
              user: {
                userId: 'user2',
                name: 'Bob',
                email: 'bob@example.com',
                password: 'hash',
              } as User,
            },
            {
              expenseId: 'exp2',
              userId: 'user3',
              shareAmount: 100,
              user: {
                userId: 'user3',
                name: 'Charlie',
                email: 'charlie@example.com',
                password: 'hash',
              } as User,
            },
          ],
        },
      ];

      const balances = calculateBalance(expenses);
      const totalBalance = balances.reduce((sum, b) => sum + b.balance, 0);

      // Critical: Money must be conserved (what's owed equals what's paid)
      expect(totalBalance).toBe(0);
    });
  });

  describe('splitAmountEvenly (R2 & S1 remainder preservation)', () => {
    it('should preserve exact total on 3-way split of 100 (no lost cent/paisa)', () => {
      const shares = splitAmountEvenly(100, 3);
      expect(shares).toEqual([33.34, 33.33, 33.33]);
      const sum = Math.round(shares.reduce((acc, s) => acc + s, 0) * 100) / 100;
      expect(sum).toBe(100);
    });

    it('should preserve exact total on micro amount 0.05 split 3 ways', () => {
      const shares = splitAmountEvenly(0.05, 3);
      expect(shares).toEqual([0.02, 0.02, 0.01]);
      const sum = Math.round(shares.reduce((acc, s) => acc + s, 0) * 100) / 100;
      expect(sum).toBe(0.05);
    });

    it('should return empty array when count is 0 or negative', () => {
      expect(splitAmountEvenly(100, 0)).toEqual([]);
      expect(splitAmountEvenly(100, -2)).toEqual([]);
    });

    it('should maintain zero-sum invariant when fed into calculateBalance (S4)', () => {
      const shares = splitAmountEvenly(100, 3);
      const users: User[] = ['u1', 'u2', 'u3'].map((id) => ({
        userId: id,
        name: id,
        email: `${id}@example.com`,
        password: null,
        preferences: {},
        createdAt: new Date(),
      }));

      const expenses: ExpenseDto[] = [
        {
          expenseId: 'e-100',
          householdId: 'h-1',
          paidById: 'u1',
          paidBy: users[0],
          amount: 100,
          description: 'Shared bill',
          splits: users.map((u, idx) => ({
            expenseId: 'e-100',
            userId: u.userId,
            shareAmount: shares[idx],
            user: u,
          })),
        },
      ];

      const balances = calculateBalance(expenses);
      const netSum = Math.round(balances.reduce((acc, b) => acc + b.balance, 0) * 100) / 100;
      expect(netSum).toBe(0);
    });
  });
});
