import { describe, it, expect, beforeEach, vi } from "vitest";
import { Role } from "@generated/prisma";
import { StatusCodes } from "http-status-codes";

vi.mock("@src/common/utils/prisma", () => ({
  default: {},
}));

vi.mock("@src/household-members/householdMember.repo");
vi.mock("@src/households/household.repo");
vi.mock("@src/chore/chore.repo");
vi.mock("@src/activities/activity.repo");
vi.mock("@src/expenses/expense.repo");
vi.mock("@src/expenses/settlement.repo");

import { HouseholdMemberService } from "@src/household-members/householdMember.service";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import { HouseholdRepository } from "@src/households/household.repo";
import { ChoreRepo } from "@src/chore/chore.repo";
import { ActivityRepo } from "@src/activities/activity.repo";
import { ExpenseRepo } from "@src/expenses/expense.repo";
import { SettlementRepo } from "@src/expenses/settlement.repo";

describe("HouseholdMemberService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getHouseholdMembersByHouseholdId", () => {
    it("should reject when requester does not belong to the household", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result =
        await HouseholdMemberService.getHouseholdMembersByHouseholdId(
          "household-123",
          "intruder-user",
        );

      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith(
        "intruder-user",
        "household-123",
      );
      expect(HouseholdMemberRepo.getByHouseholdId).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: "You do not belong to this household",
      });
    });

    it("should reject when household does not exist", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        userId: "user-123",
        householdId: "household-nonexistent",
        role: Role.MEMBER,
      } as any);
      vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue(null);

      const result =
        await HouseholdMemberService.getHouseholdMembersByHouseholdId(
          "household-nonexistent",
          "user-123",
        );

      expect(HouseholdRepository.getHouseholdById).toHaveBeenCalledWith(
        "household-nonexistent",
      );
      expect(result).toMatchObject({
        status: StatusCodes.NOT_FOUND,
        message: "Household not found",
      });
    });

    it("should return members when requester belongs to the household", async () => {
      const mockMembers = [
        {
          householdMemberId: "hm-1",
          userId: "user-123",
          householdId: "household-123",
          role: Role.ADMIN,
          user: { userId: "user-123", name: "Alice", email: "alice@test.com" },
        },
        {
          householdMemberId: "hm-2",
          userId: "user-456",
          householdId: "household-123",
          role: Role.MEMBER,
          user: { userId: "user-456", name: "Bob", email: "bob@test.com" },
        },
      ];

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        userId: "user-123",
        householdId: "household-123",
        role: Role.ADMIN,
      } as any);
      vi.mocked(HouseholdRepository.getHouseholdById).mockResolvedValue({
        householdId: "household-123",
        name: "Test House",
        inviteCode: "CODE123",
        createdAt: new Date(),
      } as any);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue(
        mockMembers as any,
      );

      const result =
        await HouseholdMemberService.getHouseholdMembersByHouseholdId(
          "household-123",
          "user-123",
        );

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: mockMembers,
      });
    });
  });

  describe("leave", () => {
    const user = (id: string) => ({ userId: id, name: id });

    const setup = ({
      members = ["alice", "bob"],
      leaver = "bob",
      role = Role.MEMBER as Role,
      expenses = [] as { paidBy: string; amount: number; split: string[] }[],
      settlements = [] as { from: string; to: string; amount: number }[],
      chores = [] as object[],
    } = {}) => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        userId: leaver,
        role,
      } as any);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue(
        members.map((id) => ({ userId: id, user: user(id) })) as any,
      );
      vi.mocked(HouseholdMemberRepo.leave).mockResolvedValue({} as any);
      vi.mocked(ExpenseRepo.getExpensesWithSplits).mockResolvedValue(
        expenses.map((e) => ({
          amount: e.amount,
          paidBy: user(e.paidBy),
          splits: e.split.map((id) => ({
            user: user(id),
            shareAmount: e.amount / e.split.length,
          })),
        })) as any,
      );
      vi.mocked(SettlementRepo.getByHouseholdId).mockResolvedValue(
        settlements.map((s) => ({
          fromUserId: s.from,
          toUserId: s.to,
          amount: s.amount,
        })) as any,
      );
      vi.mocked(ChoreRepo.getPendingByHousehold).mockResolvedValue(
        chores as any,
      );
      return HouseholdMemberService.leave(leaver, "h1");
    };

    const sharedBill = {
      paidBy: "alice",
      amount: 100,
      split: ["alice", "bob"],
    };

    it("should block a member who owes money", async () => {
      const result = await setup({ expenses: [sharedBill] });

      expect(result).toMatchObject({
        status: StatusCodes.CONFLICT,
        message:
          "Cannot leave household: you have an unsettled debt of $50.00. Please settle up with your flatmates before departing.",
      });
      expect(HouseholdMemberRepo.leave).not.toHaveBeenCalled();
    });

    it("should block a member who is owed money", async () => {
      const result = await setup({ leaver: "alice", expenses: [sharedBill] });

      expect(result.status).toBe(StatusCodes.CONFLICT);
      expect(result.message).toContain("still owe you $50.00");
      expect(HouseholdMemberRepo.leave).not.toHaveBeenCalled();
    });

    it("should allow leaving once the debt has been settled", async () => {
      const result = await setup({
        expenses: [sharedBill],
        settlements: [{ from: "bob", to: "alice", amount: 50 }],
      });

      expect(result.status).toBe(StatusCodes.OK);
      expect(HouseholdMemberRepo.leave).toHaveBeenCalledWith("bob", "h1", {
        newAdminId: undefined,
        choreAssignments: [],
      });
      expect(ActivityRepo.create).not.toHaveBeenCalled();
    });

    it("should not block on leftover cents that nobody can settle", async () => {
      // $100 / 7 = 14.2857..., paid back as 14.29 each: alice ends up at -$0.03
      const others = ["b", "c", "d", "e", "f", "g"];
      const result = await setup({
        members: ["alice", ...others],
        leaver: "alice",
        expenses: [
          { paidBy: "alice", amount: 100, split: ["alice", ...others] },
        ],
        settlements: others.map((from) => ({
          from,
          to: "alice",
          amount: 14.29,
        })),
      });

      expect(result.status).toBe(StatusCodes.OK);
    });

    it("should not be blocked by debts between other members", async () => {
      const result = await setup({
        members: ["alice", "bob", "carol"],
        leaver: "carol",
        expenses: [sharedBill],
      });

      expect(result.status).toBe(StatusCodes.OK);
    });

    it("should hand over pending chores and the admin role", async () => {
      await setup({
        role: Role.ADMIN,
        chores: [
          {
            choreId: "c1",
            description: "Dishes",
            assignedToId: "bob",
            priority: "LOW",
            frequency: "daily",
          },
        ],
      });

      expect(HouseholdMemberRepo.leave).toHaveBeenCalledWith("bob", "h1", {
        newAdminId: "alice",
        choreAssignments: [{ choreId: "c1", assignedToId: "alice" }],
      });
      expect(ActivityRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          householdId: "h1",
          userId: "bob",
          type: "CHORE_REASSIGNED",
          title: "left and handed over 1 chore",
          description: "Dishes → alice",
        }),
      );
    });

    it("should delete the household when the sole member leaves", async () => {
      const result = await setup({ members: ["bob"], role: Role.ADMIN });

      expect(result.status).toBe(StatusCodes.OK);
      expect(HouseholdRepository.delete).toHaveBeenCalledWith("h1");
      expect(HouseholdMemberRepo.leave).not.toHaveBeenCalled();
    });

    it("should reject when the user is not a member", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await HouseholdMemberService.leave("bob", "h1");

      expect(result.status).toBe(StatusCodes.NOT_FOUND);
    });

    it("should report a conflict when members change mid-leave", async () => {
      await setup();
      vi.mocked(HouseholdMemberRepo.leave).mockResolvedValue(null);

      const result = await HouseholdMemberService.leave("bob", "h1");

      expect(result.status).toBe(StatusCodes.CONFLICT);
    });
  });
});
