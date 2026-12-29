import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExpenseService } from '@src/expenses/expense.service';
import { ExpenseRepo } from '@src/expenses/expense.repo';
import { SettlementRepo } from '@src/expenses/settlement.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { HouseholdRepository } from '@src/households/household.repo';
import { ExpenseSplitService } from '@src/expense-split/expenseSplit.service';
import calculateBalance, { calculateSettlements } from '@src/expenses/calculateBalance';
import ExpenseDto from '@src/common/dtos/ExpenseDto';
import { Expense } from '@generated/prisma/client';
import { StatusCodes } from 'http-status-codes';

vi.mock('@src/expenses/expense.repo');
vi.mock('@src/expenses/settlement.repo');
vi.mock('@src/household-members/householdMember.repo');
vi.mock('@src/households/household.repo');
vi.mock('@src/expense-split/expenseSplit.service');
vi.mock('@src/expenses/calculateBalance', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@src/expenses/calculateBalance')>();
  return {
    ...actual,
    default: vi.fn(),
    calculateSettlements: vi.fn(),
  };
});

describe('ExpenseService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create expense without splits (solo expense)', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-123',
        amount: 100.0,
        description: 'Groceries',
      };

      const mockExpense: Expense = {
        expenseId: 'expense-123',
        description: 'Groceries',
        amount: 100.0,
        householdId: 'household-123',
        paidById: 'user-123',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({} as any);
      vi.mocked(ExpenseRepo.create).mockResolvedValue(mockExpense);

      const result = await ExpenseService.create(expenseDto, []);

      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith('user-123', 'household-123');
      expect(ExpenseRepo.create).toHaveBeenCalledWith(expenseDto);
      expect(ExpenseSplitService.bulkCreate).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.CREATED,
        message: 'Expense added',
        data: mockExpense,
      });
    });

    it('should auto-split across all household members when sharedWith is undefined', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-1',
        amount: 90.0,
        description: 'Utilities',
      };

      const mockExpense: Expense = {
        expenseId: 'expense-789',
        description: 'Utilities',
        amount: 90.0,
        householdId: 'household-123',
        paidById: 'user-1',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({} as any);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue([
        { userId: 'user-1' },
        { userId: 'user-2' },
        { userId: 'user-3' },
      ] as any);
      vi.mocked(ExpenseRepo.createWithSplits).mockResolvedValue({
        createdExpense: mockExpense,
        createdSplits: [],
      } as any);

      const result = await ExpenseService.create(expenseDto, undefined);

      expect(HouseholdMemberRepo.getByHouseholdId).toHaveBeenCalledWith('household-123');
      expect(ExpenseRepo.createWithSplits).toHaveBeenCalledWith(expenseDto, [
        { userId: 'user-1', shareAmount: 30.0 },
        { userId: 'user-2', shareAmount: 30.0 },
        { userId: 'user-3', shareAmount: 30.0 },
      ]);
      expect(result).toMatchObject({
        status: StatusCodes.CREATED,
        message: 'Added Expense with Expense split',
      });
    });

    it('should create expense with splits (shared expense)', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-1',
        amount: 150.0,
        description: 'Dinner',
      };

      const sharedWith = ['user-1', 'user-2', 'user-3'];

      const mockExpense: Expense = {
        expenseId: 'expense-456',
        description: 'Dinner',
        amount: 150.0,
        householdId: 'household-123',
        paidById: 'user-1',
        createdAt: new Date('2025-11-05'),
      };

      const mockSplits = [
        {
          expenseSplitId: 'split-1',
          expenseId: 'expense-456',
          userId: 'user-1',
          shareAmount: 50.0,
        },
        {
          expenseSplitId: 'split-2',
          expenseId: 'expense-456',
          userId: 'user-2',
          shareAmount: 50.0,
        },
        {
          expenseSplitId: 'split-3',
          expenseId: 'expense-456',
          userId: 'user-3',
          shareAmount: 50.0,
        },
      ];

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({} as any);
      vi.mocked(ExpenseRepo.createWithSplits).mockResolvedValue({
        createdExpense: mockExpense,
        createdSplits: mockSplits,
      } as any);

      const result = await ExpenseService.create(expenseDto, sharedWith);

      expect(ExpenseRepo.createWithSplits).toHaveBeenCalledWith(expenseDto, [
        { userId: 'user-1', shareAmount: 50.0 },
        { userId: 'user-2', shareAmount: 50.0 },
        { userId: 'user-3', shareAmount: 50.0 },
      ]);
      expect(result).toMatchObject({
        status: StatusCodes.CREATED,
        message: 'Added Expense with Expense split',
        data: {
          createdExpense: mockExpense,
          createdSplits: mockSplits,
        },
      });
    });

    it('should calculate equal splits with exact remainder preservation (R2 & S1)', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-1',
        amount: 100.0,
        description: 'Utilities',
      };

      const sharedWith = ['user-1', 'user-2', 'user-3'];

      const mockExpense: Expense = {
        expenseId: 'expense-789',
        description: 'Utilities',
        amount: 100.0,
        householdId: 'household-123',
        paidById: 'user-1',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({} as any);
      vi.mocked(ExpenseRepo.createWithSplits).mockResolvedValue({
        createdExpense: mockExpense,
        createdSplits: [],
      } as any);

      await ExpenseService.create(expenseDto, sharedWith);

      expect(ExpenseRepo.createWithSplits).toHaveBeenCalledWith(expenseDto, [
        { userId: 'user-1', shareAmount: 33.34 },
        { userId: 'user-2', shareAmount: 33.33 },
        { userId: 'user-3', shareAmount: 33.33 },
      ]);
    });

    it('should deduplicate duplicate userIds in sharedWith so no user is double-charged (R3)', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-1',
        amount: 100.0,
        description: 'Internet',
      };

      const mockExpense: Expense = {
        expenseId: 'expense-dedupe',
        description: 'Internet',
        amount: 100.0,
        householdId: 'household-123',
        paidById: 'user-1',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({} as any);
      vi.mocked(ExpenseRepo.createWithSplits).mockResolvedValue({
        createdExpense: mockExpense,
        createdSplits: [],
      } as any);

      await ExpenseService.create(expenseDto, ['user-1', 'user-2', 'user-2']);

      expect(ExpenseRepo.createWithSplits).toHaveBeenCalledWith(expenseDto, [
        { userId: 'user-1', shareAmount: 50.0 },
        { userId: 'user-2', shareAmount: 50.0 },
      ]);
    });

    it('should reject when user not member of household', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-nonmember',
        amount: 50.0,
        description: 'Unauthorized expense',
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ExpenseService.create(expenseDto, []);

      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith(
        'user-nonmember',
        'household-123'
      );
      expect(ExpenseRepo.create).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: 'User is not a member of the household',
      });
    });

    it('should handle expense creation error', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-123',
        amount: 75.0,
        description: 'Error expense',
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({} as any);
      vi.mocked(ExpenseRepo.create).mockRejectedValue(new Error('Database error'));

      const result = await ExpenseService.create(expenseDto, []);

      expect(ExpenseRepo.create).toHaveBeenCalledWith(expenseDto);
      expect(result).toMatchObject({
        status: StatusCodes.CONFLICT,
        message: 'Unable to add Expense',
      });
    });

    it('should reject when any split user in sharedWith is not a member of the household', async () => {
      const expenseDto: ExpenseDto = {
        householdId: 'household-123',
        paidById: 'user-1',
        amount: 100.0,
        description: 'Party',
      };

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockImplementation(
        async (userId: string, _householdId: string) => {
          if (userId === 'user-1') return { householdMemberId: 'hm-1' } as any;
          if (userId === 'user-2') return { householdMemberId: 'hm-2' } as any;
          return null; // user-not-in-house
        }
      );

      const result = await ExpenseService.create(expenseDto, ['user-2', 'user-not-in-house']);

      expect(ExpenseRepo.create).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: 'One or more split users do not belong to this household',
      });
    });
  });

  describe('getExpensesByHousehold', () => {
    it('should get all expenses for household', async () => {
      const mockExpenses: Expense[] = [
        {
          expenseId: 'expense-1',
          description: 'Expense 1',
          amount: 100.0,
          householdId: 'household-123',
          paidById: 'user-1',
          createdAt: new Date('2025-11-05'),
        },
        {
          expenseId: 'expense-2',
          description: 'Expense 2',
          amount: 200.0,
          householdId: 'household-123',
          paidById: 'user-2',
          createdAt: new Date('2025-11-05'),
        },
      ];

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      vi.mocked(ExpenseRepo.getExpensesByHouseholdId).mockResolvedValue(mockExpenses as any);

      const result = await ExpenseService.getExpensesByHousehold('household-123', 'user-1');

      expect(ExpenseRepo.getExpensesByHouseholdId).toHaveBeenCalledWith('household-123');
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: mockExpenses,
      });
    });
  });

  describe('delete', () => {
    it('should reject when caller is not the payer of the expense', async () => {
      const mockExpense: Expense = {
        expenseId: 'expense-123',
        description: 'To Delete',
        amount: 50.0,
        householdId: 'household-123',
        paidById: 'user-owner',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(ExpenseRepo.getExpenseByExpenseId).mockResolvedValue(mockExpense as any);

      const result = await ExpenseService.delete('expense-123', 'user-other');

      expect(ExpenseRepo.getExpenseByExpenseId).toHaveBeenCalledWith('expense-123');
      expect(ExpenseRepo.delete).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: 'You can only modify or delete your own expenses',
      });
    });

    it('should reject when caller is an admin of the household but not the payer', async () => {
      const mockExpense: Expense = {
        expenseId: 'expense-123',
        description: 'To Delete',
        amount: 50.0,
        householdId: 'household-123',
        paidById: 'user-member',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(ExpenseRepo.getExpenseByExpenseId).mockResolvedValue(mockExpense as any);

      const result = await ExpenseService.delete('expense-123', 'user-admin');

      expect(ExpenseRepo.delete).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: 'You can only modify or delete your own expenses',
      });
    });

    it('should successfully delete expense when caller is the payer', async () => {
      const mockExpense: Expense = {
        expenseId: 'expense-123',
        description: 'To Delete',
        amount: 50.0,
        householdId: 'household-123',
        paidById: 'user-123',
        createdAt: new Date('2025-11-05'),
      };

      vi.mocked(ExpenseRepo.getExpenseByExpenseId).mockResolvedValue(mockExpense as any);
      vi.mocked(ExpenseRepo.delete).mockResolvedValue(mockExpense);

      const result = await ExpenseService.delete('expense-123', 'user-123');

      expect(ExpenseRepo.getExpenseByExpenseId).toHaveBeenCalledWith('expense-123');
      expect(ExpenseRepo.delete).toHaveBeenCalledWith('expense-123');
      expect(result).toMatchObject({
        status: StatusCodes.ACCEPTED,
        message: 'Expense Deleted',
        data: mockExpense,
      });
    });

    it('should reject when expense not found', async () => {
      vi.mocked(ExpenseRepo.getExpenseByExpenseId).mockResolvedValue(null);

      const result = await ExpenseService.delete('expense-nonexistent', 'user-123');

      expect(ExpenseRepo.getExpenseByExpenseId).toHaveBeenCalledWith('expense-nonexistent');
      expect(ExpenseRepo.delete).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.NOT_FOUND,
        message: 'Expense Not found',
      });
    });
  });

  describe('getBalances', () => {
    it('should calculate balances for household', async () => {
      const mockExpensesWithSplits = [
        {
          expenseId: 'expense-1',
          amount: 100.0,
          paidById: 'user-1',
          householdId: 'household-123',
          splits: [
            { userId: 'user-1', shareAmount: 50.0 },
            { userId: 'user-2', shareAmount: 50.0 },
          ],
        },
      ];

      const mockBalances = [
        { userId: 'user-1', name: 'Alice', balance: 50.0 },
        { userId: 'user-2', name: 'Bob', balance: -50.0 },
      ];

      const mockSettlements = [
        {
          fromUserId: 'user-2',
          fromName: 'Bob',
          toUserId: 'user-1',
          toName: 'Alice',
          amount: 50.0,
        },
      ];

      const mockHouseholdMembers = [
        { userId: 'user-1', user: { name: 'Alice' } },
        { userId: 'user-2', user: { name: 'Bob' } },
      ];

      vi.mocked(ExpenseRepo.getExpensesWithSplits).mockResolvedValue(mockExpensesWithSplits as any);
      vi.mocked(calculateBalance).mockReturnValue(mockBalances as any);
      vi.mocked(calculateSettlements).mockReturnValue(mockSettlements as any);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue(
        mockHouseholdMembers as any
      );
      vi.mocked(SettlementRepo.getByHouseholdId).mockResolvedValue([]);
      vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue({
        householdId: 'household-123',
        settings: { monthlyCommunalBudget: 1800 },
      } as any);
      vi.mocked(ExpenseRepo.getMonthlyHouseholdSpend).mockResolvedValue(250.0);
      vi.mocked(ExpenseRepo.getRecentSharedBills).mockResolvedValue([]);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(ExpenseRepo.getExpensesWithSplits).toHaveBeenCalledWith('household-123');
      expect(calculateBalance).toHaveBeenCalledWith(mockExpensesWithSplits);
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: {
          balances: mockBalances,
          settlements: mockSettlements,
        },
      });
    });

    const setupBalancesMocks = (
      settings: Record<string, unknown> | undefined,
      monthlySpend: number
    ) => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      vi.mocked(ExpenseRepo.getExpensesWithSplits).mockResolvedValue([] as any);
      vi.mocked(calculateBalance).mockReturnValue([] as any);
      vi.mocked(calculateSettlements).mockReturnValue([] as any);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue([
        { userId: 'user-1', user: { name: 'Alice' } },
        { userId: 'user-2', user: { name: 'Bob' } },
      ] as any);
      vi.mocked(SettlementRepo.getByHouseholdId).mockResolvedValue([]);
      vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue(
        settings === undefined
          ? ({ householdId: 'household-123' } as any)
          : ({ householdId: 'household-123', settings } as any)
      );
      vi.mocked(ExpenseRepo.getMonthlyHouseholdSpend).mockResolvedValue(monthlySpend);
      vi.mocked(ExpenseRepo.getRecentSharedBills).mockResolvedValue([]);
    };

    it('returns zero budget when no budget is configured and nothing was spent', async () => {
      setupBalancesMocks({}, 0);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: { budget: { spent: 0, total: 0, percent: 0 } },
      });
    });

    it('keeps the real month-to-date spend when no budget is configured', async () => {
      setupBalancesMocks({}, 250);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: { budget: { spent: 250, total: 0, percent: 0 } },
      });
    });

    it('returns zero budget when the configured budget is 0', async () => {
      setupBalancesMocks({ monthlyCommunalBudget: 0 }, 250);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: { budget: { spent: 250, total: 0, percent: 0 } },
      });
    });

    it('derives the budget from settings when a budget is configured', async () => {
      setupBalancesMocks({ monthlyCommunalBudget: 1800 }, 250);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: { budget: { spent: 250, total: 1800, percent: 14 } },
      });
    });

    it('caps the budget percent at 100 when spend exceeds the budget', async () => {
      setupBalancesMocks({ monthlyCommunalBudget: 1800 }, 2000);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: { budget: { spent: 2000, total: 1800, percent: 100 } },
      });
    });

    it('returns zero budget when the household has no settings', async () => {
      setupBalancesMocks(undefined, 250);

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      const result = await ExpenseService.getBalances('household-123', 'user-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: { budget: { spent: 250, total: 0, percent: 0 } },
      });
    });
  });
});
