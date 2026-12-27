import { StatusCodes } from "http-status-codes";
import { Expense } from "@generated/prisma";
import ExpenseDto from "@src/common/dtos/ExpenseDto";
import ExpenseSplitDto from "@src/common/dtos/ExpenseSplitDto";
import { ApiResponse } from "@src/common/utils/ApiResponse";
import { ExpenseSplitService } from "@src/expense-split/expenseSplit.service";
import { ExpenseRepo } from "@src/expenses/expense.repo";
import { SettlementRepo } from "@src/expenses/settlement.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import calculateBalance, {
  calculateSettlements,
} from "@src/expenses/calculateBalance";
import {
  BalanceMember,
  calculateMemberBalances,
} from "@src/expenses/memberBalances";
import { HouseholdRepository } from "@src/households/household.repo";
import { ActivityService } from "@src/activities/activity.service";
import { ActivityType } from "@generated/prisma";
import { householdEventHub } from "@src/events/householdEventHub";

export class ExpenseService {
  static async create(expense: ExpenseDto, sharedWith?: string[]) {
    if (
      typeof expense.amount !== "number" ||
      isNaN(expense.amount) ||
      !isFinite(expense.amount) ||
      expense.amount <= 0
    ) {
      return ApiResponse.error(
        "Expense amount must be a positive number greater than 0",
        StatusCodes.BAD_REQUEST,
      );
    }

    if (expense.amount > 1000000) {
      return ApiResponse.error(
        "Expense amount exceeds maximum allowable limit of $1,000,000",
        StatusCodes.BAD_REQUEST,
      );
    }

    const isHouseholdMember = await HouseholdMemberRepo.isExistingUser(
      expense.paidById,
      expense.householdId,
    );

    if (!isHouseholdMember)
      return ApiResponse.error("User is not a member of the household");

    // If sharedWith is undefined, default to splitting equally across all active household members
    let resolvedSharedWith = sharedWith;
    if (resolvedSharedWith === undefined) {
      const householdMembers = await HouseholdMemberRepo.getByHouseholdId(
        expense.householdId,
      );
      resolvedSharedWith = (householdMembers || []).map((m) => m.userId);
    }

    if (resolvedSharedWith && resolvedSharedWith.length > 0) {
      for (const splitUserId of resolvedSharedWith) {
        const isMember = await HouseholdMemberRepo.isExistingUser(
          splitUserId,
          expense.householdId,
        );
        if (!isMember) {
          return ApiResponse.error(
            "One or more split users do not belong to this household",
            StatusCodes.BAD_REQUEST,
          );
        }
      }
    }

    try {
      const createdExpense: Expense = await ExpenseRepo.create(expense);

      void ActivityService.logActivity({
        householdId: expense.householdId,
        userId: expense.paidById,
        type: ActivityType.EXPENSE,
        title: `logged $${createdExpense.amount.toFixed(2)} ${createdExpense.description}`,
        description: `${createdExpense.description}`,
        metadata: {
          amount: createdExpense.amount,
          expenseId: createdExpense.expenseId,
          description: createdExpense.description,
        },
      });

      const publishExpenseCreated = () => {
        householdEventHub.publish({
          householdId: expense.householdId,
          action: "EXPENSE_CREATED",
          payload: {
            actorId: expense.paidById,
            expenseId: createdExpense.expenseId,
            description: createdExpense.description,
          },
        });
      };

      if (!resolvedSharedWith || !resolvedSharedWith?.length) {
        publishExpenseCreated();
        return ApiResponse.success(
          createdExpense,
          "Expense added",
          StatusCodes.CREATED,
        );
      } else {
        const shareAmount = createdExpense.amount / resolvedSharedWith.length;

        const splits: ExpenseSplitDto[] = resolvedSharedWith.map((userId) => ({
          expenseId: createdExpense.expenseId,
          userId: userId,
          shareAmount: shareAmount,
        }));

        const createdSplits = await ExpenseSplitService.bulkCreate(splits);

        publishExpenseCreated();

        return ApiResponse.success(
          { createdExpense: createdExpense, createdSplits: createdSplits },
          "Added Expense with Expense split",
          StatusCodes.CREATED,
        );
      }
    } catch (error) {
      console.error(error);
      return ApiResponse.error("Unable to add Expense", StatusCodes.CONFLICT);
    }
  }

  static async getExpensesByHousehold(householdId: string) {
    const expenses: Expense[] =
      await ExpenseRepo.getExpensesByHouseholdId(householdId);

    return ApiResponse.success(expenses);
  }

  static async delete(expenseId: string, userId?: string) {
    const expense = await ExpenseRepo.getExpenseByExpenseId(expenseId);

    if (!expense)
      return ApiResponse.error("Expense Not found", StatusCodes.NOT_FOUND);

    if (userId && expense.paidById !== userId) {
      return ApiResponse.error(
        "You can only modify or delete your own expenses",
        StatusCodes.FORBIDDEN,
      );
    }

    const deleteExpenseResponse = await ExpenseRepo.delete(expenseId);

    return ApiResponse.success(
      deleteExpenseResponse,
      "Expense Deleted",
      StatusCodes.ACCEPTED,
    );
  }

  /**
   * Payments still needed to settle up the given members, after recorded
   * settlements. This is the same list `getBalances` shows to users.
   */
  static async getOutstandingSettlements(
    householdId: string,
    members: BalanceMember[],
  ) {
    const [expenses, settlements] = await Promise.all([
      ExpenseRepo.getExpensesWithSplits(householdId),
      SettlementRepo.getByHouseholdId(householdId),
    ]);

    return calculateSettlements(
      calculateMemberBalances(
        members,
        expenses as unknown as ExpenseDto[],
        settlements,
      ),
    );
  }

  static async getBalances(householdId: string) {
    const expenses = await ExpenseRepo.getExpensesWithSplits(householdId);

    if (!expenses)
      return ApiResponse.error(
        `Unable to fetch expenses for the household: ${householdId}`,
      );

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );

    // Fetch household members, settlements, settings, spend, and recent bills in parallel
    const [
      householdMembers,
      settlements,
      household,
      monthlySpend,
      recentBillsRaw,
    ] = await Promise.all([
      HouseholdMemberRepo.getByHouseholdId(householdId),
      SettlementRepo.getByHouseholdId(householdId),
      HouseholdRepository.getHouseholdById(householdId),
      ExpenseRepo.getMonthlyHouseholdSpend(
        householdId,
        startOfMonth,
        endOfMonth,
      ),
      ExpenseRepo.getRecentSharedBills(householdId, 2),
    ]);

    const recentBills = (recentBillsRaw || []).map((b) => {
      const splitCount = b.splits && b.splits.length > 0 ? b.splits.length : 1;
      const userShare = Math.round((b.amount / splitCount) * 100) / 100;
      return {
        id: b.expenseId,
        description: b.description,
        payerName: b.paidBy?.name || "Roommate",
        payerInitial: (b.paidBy?.name || "R").charAt(0).toUpperCase(),
        totalAmount: b.amount,
        userShare,
        splitCount,
        createdAt: b.createdAt,
      };
    });

    const settings = (household?.settings as Record<string, any>) || {};
    const parsedBudget = Number(settings.monthlyCommunalBudget);
    const monthlyBudget =
      Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 0;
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
        balances: calculateBalance(expenses as unknown as ExpenseDto[]),
        settlements: [],
        recentBills,
        budget,
      });
    }

    // Complete balance list (including $0 members), net of settlements
    const allBalances = calculateMemberBalances(
      householdMembers,
      expenses as unknown as ExpenseDto[],
      settlements ?? [],
    );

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
