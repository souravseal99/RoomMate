import { describe, it, expect, beforeEach, vi } from "vitest";
import { Request, Response, NextFunction } from "express";
import { ActivityType, Role } from "@generated/prisma";
import { StatusCodes } from "http-status-codes";

vi.mock("@src/common/utils/prisma", () => ({
  default: {},
}));

vi.mock("@src/expenses/expense.repo");
vi.mock("@src/expenses/settlement.repo");
vi.mock("@src/expense-split/expenseSplit.repo");
vi.mock("@src/household-members/householdMember.repo");
vi.mock("@src/households/household.repo");
vi.mock("@src/activities/activity.service", () => ({
  ActivityService: {
    logActivity: vi.fn(),
  },
}));

import { ExpenseController } from "@src/expenses/expense.controller";
import { ExpenseRepo } from "@src/expenses/expense.repo";
import { SettlementRepo } from "@src/expenses/settlement.repo";
import { ExpenseSplitRepo } from "@src/expense-split/expenseSplit.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import { HouseholdRepository } from "@src/households/household.repo";
import { ActivityService } from "@src/activities/activity.service";
import { authorizeHousehold } from "@src/auth/middlewares/authorizeHousehold";
import calculateBalance, {
  calculateSettlements,
} from "@src/expenses/calculateBalance";
import ExpenseDto from "@src/common/dtos/ExpenseDto";

type MockRequest = Partial<Request> & {
  user?: { userId: string; role?: string };
};

async function runEndpoint({
  middleware,
  controller,
  req,
}: {
  middleware?: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => Promise<any> | any;
  controller: (req: Request, res: Response) => Promise<any> | any;
  req: MockRequest;
}) {
  let statusCode = 200;
  let responseData: any = null;

  const res: Partial<Response> = {
    status: vi.fn().mockImplementation((code: number) => {
      statusCode = code;
      return res;
    }),
    json: vi.fn().mockImplementation((data: any) => {
      responseData = data;
      return res;
    }),
  };

  let nextCalled = false;
  const next: NextFunction = vi.fn().mockImplementation(() => {
    nextCalled = true;
  });

  if (middleware) {
    await middleware(req as Request, res as Response, next);
    if (!nextCalled) {
      return { status: statusCode, body: responseData };
    }
  }

  await controller(req as Request, res as Response);
  return { status: statusCode, body: responseData };
}

describe("Expenses Debt Minimization, Settlements & Authorization Integration", () => {
  const HOUSEHOLD_ID = "house-int-1";
  const MEMBERS = [
    {
      householdMemberId: "hm-1",
      householdId: HOUSEHOLD_ID,
      userId: "user-a",
      role: Role.MEMBER,
      user: { userId: "user-a", name: "Alice" },
    },
    {
      householdMemberId: "hm-2",
      householdId: HOUSEHOLD_ID,
      userId: "user-b",
      role: Role.ADMIN,
      user: { userId: "user-b", name: "Bob" },
    },
    {
      householdMemberId: "hm-3",
      householdId: HOUSEHOLD_ID,
      userId: "user-c",
      role: Role.MEMBER,
      user: { userId: "user-c", name: "Charlie" },
    },
    {
      householdMemberId: "hm-4",
      householdId: HOUSEHOLD_ID,
      userId: "user-d",
      role: Role.MEMBER,
      user: { userId: "user-d", name: "Diana" },
    },
  ];

  let expensesStore: any[];
  let splitsStore: any[];
  let settlementsStore: any[];
  let idCounter: number;

  beforeEach(() => {
    vi.clearAllMocks();
    expensesStore = [];
    splitsStore = [];
    settlementsStore = [];
    idCounter = 1;

    vi.mocked(HouseholdMemberRepo.isExistingUser).mockImplementation(
      async (userId: string, householdId: string) => {
        if (householdId !== HOUSEHOLD_ID) return null;
        return (MEMBERS.find((m) => m.userId === userId) as any) ?? null;
      },
    );

    vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockImplementation(
      async (householdId: string) => {
        return householdId === HOUSEHOLD_ID ? (MEMBERS as any) : [];
      },
    );

    vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue({
      householdId: HOUSEHOLD_ID,
      settings: { monthlyCommunalBudget: 2000 },
    } as any);

    vi.mocked(ExpenseRepo.create).mockImplementation(async (dto: any) => {
      const record = {
        expenseId: `exp-${idCounter++}`,
        householdId: dto.householdId,
        paidById: dto.paidById,
        amount: dto.amount,
        description: dto.description,
        createdAt: new Date("2026-12-01T10:00:00Z"),
      };
      expensesStore.push(record);
      return record as any;
    });

    vi.mocked(ExpenseSplitRepo.bulkCreate).mockImplementation(
      async (splits: any[]) => {
        const created = splits.map((s) => ({
          splitId: `split-${idCounter++}`,
          ...s,
        }));
        splitsStore.push(...created);
        return created as any;
      },
    );

    vi.mocked(ExpenseRepo.getExpensesWithSplits).mockImplementation(
      async (householdId: string) => {
        return expensesStore
          .filter((e) => e.householdId === householdId)
          .map((e) => {
            const payer = MEMBERS.find((m) => m.userId === e.paidById)?.user;
            const expSplits = splitsStore
              .filter((s) => s.expenseId === e.expenseId)
              .map((s) => ({
                ...s,
                user: MEMBERS.find((m) => m.userId === s.userId)?.user,
              }));
            return {
              ...e,
              paidBy: payer,
              splits: expSplits,
            };
          }) as any;
      },
    );

    vi.mocked(ExpenseRepo.getExpenseByExpenseId).mockImplementation(
      async (expenseId: string) => {
        return (
          (expensesStore.find((e) => e.expenseId === expenseId) as any) ?? null
        );
      },
    );

    vi.mocked(ExpenseRepo.delete).mockImplementation(
      async (expenseId: string) => {
        const idx = expensesStore.findIndex((e) => e.expenseId === expenseId);
        if (idx === -1) return null as any;
        const [removed] = expensesStore.splice(idx, 1);
        splitsStore = splitsStore.filter((s) => s.expenseId !== expenseId);
        return removed;
      },
    );

    vi.mocked(ExpenseRepo.getMonthlyHouseholdSpend).mockImplementation(
      async (householdId: string) => {
        return expensesStore
          .filter((e) => e.householdId === householdId)
          .reduce((sum, e) => sum + e.amount, 0);
      },
    );

    vi.mocked(ExpenseRepo.getRecentSharedBills).mockResolvedValue([] as any);

    vi.mocked(SettlementRepo.create).mockImplementation(async (dto: any) => {
      const record = {
        settlementId: `settle-${idCounter++}`,
        fromUserId: dto.fromUserId,
        toUserId: dto.toUserId,
        householdId: dto.householdId,
        amount: dto.amount,
        settledAt: new Date("2026-12-01T12:00:00Z"),
      };
      settlementsStore.push(record);
      return record as any;
    });

    vi.mocked(SettlementRepo.getByHouseholdId).mockImplementation(
      async (householdId: string) => {
        return settlementsStore.filter(
          (s) => s.householdId === householdId,
        ) as any;
      },
    );
  });

  describe("1. Multi-Party Debt Minimization", () => {
    it("eliminates circular debts (A -> B -> C -> A) with zero phantom settlements", async () => {
      // Alice pays $50 for Bob, Bob pays $50 for Charlie, Charlie pays $50 for Alice
      await runEndpoint({
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-a" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 50,
            description: "Dinner for Bob",
            sharedWith: ["user-b"],
          },
        },
      });
      await runEndpoint({
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-b" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 50,
            description: "Lunch for Charlie",
            sharedWith: ["user-c"],
          },
        },
      });
      await runEndpoint({
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-c" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 50,
            description: "Groceries for Alice",
            sharedWith: ["user-a"],
          },
        },
      });

      const balancesRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.getBalances,
        req: {
          user: { userId: "user-a" },
          params: { householdId: HOUSEHOLD_ID },
        },
      });

      expect(balancesRes.status).toBe(StatusCodes.OK);
      for (const entry of balancesRes.body.data.balances) {
        expect(entry.balance).toBe(0);
      }
      expect(balancesRes.body.data.settlements).toEqual([]);
    });

    it("minimizes transactions across 4+ flatmates using greedy debt simplification", async () => {
      // Alice pays $120 shared across all 4 (A:+90, B:-30, C:-30, D:-30)
      await runEndpoint({
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-a" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 120,
            description: "Monthly Wi-Fi + Utilities",
            sharedWith: ["user-a", "user-b", "user-c", "user-d"],
          },
        },
      });
      // Bob pays $80 shared with Charlie and Diana (B:+80, C:-40, D:-40)
      await runEndpoint({
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-b" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 80,
            description: "Shared Supplies",
            sharedWith: ["user-c", "user-d"],
          },
        },
      });
      // Net balances: A:+90, B:+50, C:-70, D:-70

      const balancesRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.getBalances,
        req: {
          user: { userId: "user-a" },
          params: { householdId: HOUSEHOLD_ID },
        },
      });

      const { balances, settlements } = balancesRes.body.data;
      const netSum = balances.reduce(
        (acc: number, b: { balance: number }) => acc + b.balance,
        0,
      );
      expect(Math.round(netSum * 100) / 100).toBe(0);

      // Greedy simplification across 4 flatmates settles in <= N-1 (3) transactions
      expect(settlements.length).toBeLessThanOrEqual(3);
      const totalSettled = settlements.reduce(
        (acc: number, s: { amount: number }) => acc + s.amount,
        0,
      );
      expect(Math.round(totalSettled * 100) / 100).toBe(140);
    });
  });

  describe("2. Penny Rounding & Decimal Precision", () => {
    it("splits $100.00 across 3 members as $33.34, $33.33, $33.33 preserving exact sum", async () => {
      const createRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-a" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 100.0,
            description: "Electric Bill",
            sharedWith: ["user-a", "user-b", "user-c"],
          },
        },
      });

      expect(createRes.status).toBe(StatusCodes.CREATED);
      const createdSplits = createRes.body.data.createdSplits;
      const amounts = createdSplits.map((s: any) => s.shareAmount);

      expect(amounts).toEqual([33.34, 33.33, 33.33]);
      const splitSum =
        Math.round(amounts.reduce((a: number, b: number) => a + b, 0) * 100) /
        100;
      expect(splitSum).toBe(100.0);

      // Net balances from calculateBalance must sum to exactly $0.00
      const expensesWithSplits =
        await ExpenseRepo.getExpensesWithSplits(HOUSEHOLD_ID);
      const balances = calculateBalance(
        expensesWithSplits as unknown as ExpenseDto[],
      );
      const totalBalance =
        Math.round(balances.reduce((sum, b) => sum + b.balance, 0) * 100) / 100;
      expect(totalBalance).toBe(0);
    });

    it("handles sub-dollar odd-cent splits ($0.05 across 2) without floating-point drift", async () => {
      const createRes = await runEndpoint({
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-a" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 0.05,
            description: "Micro Fee",
            sharedWith: ["user-a", "user-b"],
          },
        },
      });

      expect(createRes.status).toBe(StatusCodes.CREATED);
      const amounts = createRes.body.data.createdSplits.map(
        (s: any) => s.shareAmount,
      );
      expect(amounts).toEqual([0.03, 0.02]);
    });
  });

  describe("3. Settlement Clearing & Activity Dispatch", () => {
    it("clears debtor & creditor balances to $0.00 and dispatches SETTLEMENT activity", async () => {
      // Alice pays $100 split equally with Bob -> Bob owes Alice $50
      await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-a" },
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 100,
            description: "Internet Bill",
            sharedWith: ["user-a", "user-b"],
          },
        },
      });

      const beforeRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.getBalances,
        req: {
          user: { userId: "user-b" },
          params: { householdId: HOUSEHOLD_ID },
        },
      });
      expect(beforeRes.body.data.settlements).toHaveLength(1);
      expect(beforeRes.body.data.settlements[0]).toMatchObject({
        fromUserId: "user-b",
        toUserId: "user-a",
        amount: 50,
      });

      // Bob settles $50 with Alice
      const settleRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.createSettlement,
        req: {
          user: { userId: "user-b" },
          body: {
            fromUserId: "user-b",
            toUserId: "user-a",
            householdId: HOUSEHOLD_ID,
            amount: 50,
          },
        },
      });

      expect(settleRes.status).toBe(StatusCodes.CREATED);
      expect(ActivityService.logActivity).toHaveBeenCalledWith(
        expect.objectContaining({
          householdId: HOUSEHOLD_ID,
          userId: "user-b",
          type: ActivityType.SETTLEMENT,
          metadata: expect.objectContaining({
            amount: 50,
            toUserId: "user-a",
          }),
        }),
      );

      // Re-fetch balances: both Alice and Bob must be at $0.00 with 0 open settlements
      const afterRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.getBalances,
        req: {
          user: { userId: "user-a" },
          params: { householdId: HOUSEHOLD_ID },
        },
      });

      const aliceBalance = afterRes.body.data.balances.find(
        (b: any) => b.userId === "user-a",
      )?.balance;
      const bobBalance = afterRes.body.data.balances.find(
        (b: any) => b.userId === "user-b",
      )?.balance;

      expect(aliceBalance).toBe(0);
      expect(bobBalance).toBe(0);
      expect(afterRes.body.data.settlements).toEqual([]);
    });
  });

  describe("4. Tamper-Proof Expense Authorization (Security)", () => {
    it("returns 403 FORBIDDEN when a non-creator (even Household ADMIN) tries to delete another user's expense", async () => {
      const createRes = await runEndpoint({
        middleware: authorizeHousehold(),
        controller: ExpenseController.create,
        req: {
          user: { userId: "user-a" }, // Alice (MEMBER) creates the expense
          body: {
            householdId: HOUSEHOLD_ID,
            amount: 60,
            description: "Water Filter",
            sharedWith: ["user-a", "user-b"],
          },
        },
      });

      const expenseId = createRes.body.data.createdExpense.expenseId;

      // Bob has Role.ADMIN in HOUSEHOLD_ID, but is NOT the creator
      const deleteAttempt = await runEndpoint({
        controller: ExpenseController.delete,
        req: {
          user: { userId: "user-b", role: Role.ADMIN },
          params: { expenseId },
        },
      });

      expect(deleteAttempt.status).toBe(StatusCodes.FORBIDDEN);
      expect(deleteAttempt.body.message).toMatch(
        /only modify or delete your own expenses/i,
      );
      expect(ExpenseRepo.delete).not.toHaveBeenCalled();

      // Creator (Alice) can delete her own expense
      const creatorDelete = await runEndpoint({
        controller: ExpenseController.delete,
        req: {
          user: { userId: "user-a" },
          params: { expenseId },
        },
      });

      expect(creatorDelete.status).toBe(StatusCodes.ACCEPTED);
      expect(ExpenseRepo.delete).toHaveBeenCalledWith(expenseId);
    });
  });
});
