import { StatusCodes } from 'http-status-codes';
import { createModuleLogger } from '@common/utils/logger';

const logger = createModuleLogger('expenses');
import { Expense } from '@generated/prisma/client';
import ExpenseDto from '@src/common/dtos/ExpenseDto';
import { ApiResponse } from '@src/common/utils/ApiResponse';
import { ExpenseRepo } from '@src/expenses/expense.repo';
import { SettlementRepo } from '@src/expenses/settlement.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { AUTHZ_ERRORS, authorizeHouseholdMember } from '@src/common/utils/householdAuth';
import calculateBalance, {
  calculateSettlements,
  splitAmountEvenly,
  BalanceEntry,
} from '@src/expenses/calculateBalance';
import { HouseholdRepository } from '@src/households/household.repo';
import { ActivityService } from '@src/activities/activity.service';
import { ActivityType, NotificationType } from '@generated/prisma/client';
import { householdEventHub } from '@src/events/householdEventHub';
import { NotificationService } from '@src/notifications/notification.service';

export class ExpenseService {
  static async create(expense: ExpenseDto, sharedWith?: string[]) {
    if (
      typeof expense.amount !== 'number' ||
      isNaN(expense.amount) ||
      !isFinite(expense.amount) ||
      expense.amount <= 0
    ) {
      return ApiResponse.error(
        'Expense amount must be a positive number greater than 0',
        StatusCodes.BAD_REQUEST
      );
    }

    if (expense.amount > 1000000) {
      return ApiResponse.error(
        'Expense amount exceeds maximum allowable limit of 1,000,000',
        StatusCodes.BAD_REQUEST
      );
    }

    const isHouseholdMember = await HouseholdMemberRepo.isExistingUser(
      expense.paidById,
      expense.householdId
    );

    if (!isHouseholdMember) return ApiResponse.error('User is not a member of the household');

    // If sharedWith is undefined, default to splitting equally across all active household members
    let resolvedSharedWith = sharedWith;
    if (resolvedSharedWith === undefined) {
      const householdMembers = await HouseholdMemberRepo.getByHouseholdId(expense.householdId);
      resolvedSharedWith = (householdMembers || []).map((m) => m.userId);
    }

    // Deduplicate split recipients so no user is ever charged twice (R3).
    const uniqueSharedWith = resolvedSharedWith ? Array.from(new Set(resolvedSharedWith)) : [];

    if (uniqueSharedWith.length > 0) {
      for (const splitUserId of uniqueSharedWith) {
        const isMember = await HouseholdMemberRepo.isExistingUser(splitUserId, expense.householdId);
        if (!isMember) {
          return ApiResponse.error(
            'One or more split users do not belong to this household',
            StatusCodes.BAD_REQUEST
          );
        }
      }
    }

    try {
      const publishExpenseCreated = (createdExpense: Expense) => {
        void ActivityService.logActivity({
          householdId: expense.householdId,
          userId: expense.paidById,
          type: ActivityType.EXPENSE,
          title: `logged ${createdExpense.amount.toFixed(2)} ${createdExpense.description}`,
          description: `${createdExpense.description}`,
          metadata: {
            amount: createdExpense.amount,
            expenseId: createdExpense.expenseId,
            description: createdExpense.description,
          },
        });
        householdEventHub.publish({
          householdId: expense.householdId,
          action: 'EXPENSE_CREATED',
          payload: {
            actorId: expense.paidById,
            expenseId: createdExpense.expenseId,
            description: createdExpense.description,
          },
        });
        void NotificationService.notifyHousehold({
          householdId: expense.householdId,
          actorId: expense.paidById,
          type: NotificationType.EXPENSE_ADDED,
          title: 'New shared expense',
          body: `${createdExpense.description} (${createdExpense.amount.toFixed(2)}) was added.`,
          metadata: {
            expenseId: createdExpense.expenseId,
            amount: createdExpense.amount,
            route: '/expenses',
          },
          prefKey: 'expenseAdded',
        });
      };

      if (uniqueSharedWith.length === 0) {
        const createdExpense: Expense = await ExpenseRepo.create(expense);
        publishExpenseCreated(createdExpense);
        return ApiResponse.success(createdExpense, 'Expense added', StatusCodes.CREATED);
      }

      const shares = splitAmountEvenly(expense.amount, uniqueSharedWith.length);
      const splits = uniqueSharedWith.map((userId, idx) => ({
        userId,
        shareAmount: shares[idx],
      }));

      // Atomically persist expense + splits so partial failures roll back cleanly (R1).
      const { createdExpense, createdSplits } = await ExpenseRepo.createWithSplits(expense, splits);

      publishExpenseCreated(createdExpense);

      return ApiResponse.success(
        { createdExpense, createdSplits },
        'Added Expense with Expense split',
        StatusCodes.CREATED
      );
    } catch (error) {
      logger.error({ err: error }, 'Error adding expense');
      return ApiResponse.error('Unable to add Expense', StatusCodes.CONFLICT);
    }
  }

  static async getExpensesByHousehold(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    const expenses: Expense[] = await ExpenseRepo.getExpensesByHouseholdId(householdId);

    return ApiResponse.success(expenses);
  }

  static async delete(expenseId: string, userId: string) {
    if (!userId || !userId.trim()) {
      return ApiResponse.error(AUTHZ_ERRORS.MISSING_USER, StatusCodes.UNAUTHORIZED);
    }

    const expense = await ExpenseRepo.getExpenseByExpenseId(expenseId);

    if (!expense) return ApiResponse.error('Expense Not found', StatusCodes.NOT_FOUND);

    if (expense.paidById !== userId) {
      return ApiResponse.error(
        'You can only modify or delete your own expenses',
        StatusCodes.FORBIDDEN
      );
    }

    const deleteExpenseResponse = await ExpenseRepo.delete(expenseId);

    return ApiResponse.success(deleteExpenseResponse, 'Expense Deleted', StatusCodes.ACCEPTED);
  }

  static async getBalances(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    const expenses = await ExpenseRepo.getExpensesWithSplits(householdId);

    if (!expenses) return ApiResponse.error('Unable to fetch expenses for the household');

    const balances = calculateBalance(expenses as unknown as ExpenseDto[]);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Fetch household members, settlements, settings, spend, and recent bills in parallel
    const [householdMembers, settlements, household, monthlySpend, recentBillsRaw] =
      await Promise.all([
        HouseholdMemberRepo.getByHouseholdId(householdId),
        SettlementRepo.getByHouseholdId(householdId),
        HouseholdRepository.getHouseholdById(householdId),
        ExpenseRepo.getMonthlyHouseholdSpend(householdId, startOfMonth, endOfMonth),
        ExpenseRepo.getRecentSharedBills(householdId, 2),
      ]);

    const recentBills = (recentBillsRaw || []).map((b) => {
      const splitCount = b.splits && b.splits.length > 0 ? b.splits.length : 1;
      const userShare = Math.round((b.amount / splitCount) * 100) / 100;
      return {
        id: b.expenseId,
        description: b.description,
        payerName: b.paidBy?.name || 'Roommate',
        payerInitial: (b.paidBy?.name || 'R').charAt(0).toUpperCase(),
        totalAmount: b.amount,
        userShare,
        splitCount,
        createdAt: b.createdAt,
      };
    });

    const settings = (household?.settings as Record<string, any>) || {};
    const parsedBudget = Number(settings.monthlyCommunalBudget);
    const monthlyBudget = Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 0;
    const budgetPercent =
      monthlyBudget > 0
        ? Math.min(Math.round(((monthlySpend || 0) / monthlyBudget) * 100), 100)
        : 0;
    const budget = {
      spent: Math.round((monthlySpend || 0) * 100) / 100,
      total: monthlyBudget,
      percent: budgetPercent,
    };

    // If no household members found, return the calculated balances
    if (!householdMembers || householdMembers.length === 0) {
      return ApiResponse.success({
        balances: balances,
        settlements: [],
        recentBills,
        budget,
      });
    }

    // Create a map of existing balances
    const balanceMap = new Map(balances.map((b) => [b.userId, b]));

    // Build complete balance list including $0 members
    let allBalances: BalanceEntry[] = householdMembers.map((member) => {
      const existing = balanceMap.get(member.userId);
      return {
        userId: member.userId,
        name: member.user.name,
        balance: existing?.balance ?? 0,
      };
    });

    // Get settlements and subtract them from balances
    if (settlements && settlements.length > 0) {
      // Create a mutable copy of balances
      const balanceAdjustmentMap = new Map<string, number>();

      // Calculate settlement adjustments
      settlements.forEach((settlement) => {
        // fromUser paid, so their balance increases (less negative/more positive)
        const currentFrom = balanceAdjustmentMap.get(settlement.fromUserId) ?? 0;
        balanceAdjustmentMap.set(settlement.fromUserId, currentFrom + settlement.amount);

        // toUser received, so their balance decreases (more negative/less positive)
        const currentTo = balanceAdjustmentMap.get(settlement.toUserId) ?? 0;
        balanceAdjustmentMap.set(settlement.toUserId, currentTo - settlement.amount);
      });

      // Apply adjustments to balances
      allBalances = allBalances.map((entry) => {
        const adjustment = balanceAdjustmentMap.get(entry.userId) ?? 0;
        return {
          ...entry,
          balance: Math.round((entry.balance + adjustment) * 100) / 100,
        };
      });
    }

    // Recalculate settlements from the adjusted balances
    const adjustedSettlements = calculateSettlements(allBalances);

    return ApiResponse.success({
      balances: allBalances,
      settlements: adjustedSettlements,
      recentBills,
      budget,
    });
  }
}
