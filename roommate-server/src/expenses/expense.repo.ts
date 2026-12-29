import { Expense } from '@generated/prisma/client';
import ExpenseDto from '@src/common/dtos/ExpenseDto';
import prisma from '@src/common/utils/prisma';

export class ExpenseRepo {
  static async create(expense: ExpenseDto) {
    return await prisma.expense.create({
      data: expense as Expense,
    });
  }

  /** Atomically creates an expense and all of its split rows in one DB transaction (R1). */
  static async createWithSplits(
    expense: ExpenseDto,
    splits: Array<{ userId: string; shareAmount: number }>
  ) {
    return await prisma.$transaction(async (tx) => {
      const createdExpense = await tx.expense.create({
        data: expense as Expense,
      });

      const createdSplits = await tx.expenseSplit.createManyAndReturn({
        data: splits.map((s) => ({
          expenseId: createdExpense.expenseId,
          userId: s.userId,
          shareAmount: s.shareAmount,
        })),
      });

      return { createdExpense, createdSplits };
    });
  }

  static async getExpensesByHouseholdId(householdId: string) {
    return await prisma.expense.findMany({
      where: { householdId: householdId },
      orderBy: { createdAt: 'desc' },
      include: {
        paidBy: {
          select: {
            name: true,
            userId: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                userId: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  static async getExpenseByExpenseId(expenseId: string) {
    return await prisma.expense.findUnique({
      where: { expenseId: expenseId },
      include: {
        paidBy: {
          select: {
            name: true,
            userId: true,
          },
        },
      },
    });
  }

  static async delete(expenseId: string) {
    return await prisma.$transaction(async (tx) => {
      await tx.expenseSplit.deleteMany({
        where: { expenseId: expenseId },
      });

      return await tx.expense.delete({
        where: { expenseId: expenseId },
      });
    });
  }

  static async getExpensesWithSplits(householdId: string) {
    return await prisma.expense.findMany({
      where: { householdId },
      include: {
        paidBy: {
          select: {
            userId: true,
            name: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                userId: true,
                name: true,
              },
            },
          },
        },
      },
    });
  }

  static async getMonthlyHouseholdSpend(
    householdId: string,
    startDate: Date,
    endDate: Date
  ): Promise<number> {
    const res = await prisma.expense.aggregate({
      where: {
        householdId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        amount: true,
      },
    });
    return res._sum.amount || 0;
  }

  static async getRecentSharedBills(householdId: string, limit = 2) {
    return await prisma.expense.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        paidBy: {
          select: {
            userId: true,
            name: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                userId: true,
                name: true,
              },
            },
          },
        },
      },
    });
  }
}
