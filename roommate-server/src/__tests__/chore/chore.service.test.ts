import { describe, it, expect, beforeEach, vi } from "vitest";
import { ChoreService } from "@src/chore/chore.service";
import { ChoreRepo } from "@src/chore/chore.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import { ActivityService } from "@src/activities/activity.service";
import { StatusCodes } from "http-status-codes";
import { Role } from "@generated/prisma";

vi.mock("@src/chore/chore.repo");
vi.mock("@src/household-members/householdMember.repo");
vi.mock("@src/activities/activity.service", () => ({
  ActivityService: {
    logActivity: vi.fn().mockResolvedValue({}),
    removeChoreActivity: vi.fn().mockResolvedValue({ count: 1 }),
    getRecentChoreCompletions: vi.fn().mockResolvedValue([]),
    revertLatestChoreCompletion: vi.fn().mockResolvedValue({
      reverted: false,
      cycleDueDate: null,
      rolledOver: false,
    }),
  },
}));

describe("ChoreService Authorization & Boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("add", () => {
    it("should reject when assignedToId does not belong to the household", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.add({
        description: "Wash dishes",
        householdId: "household-123",
        assignedToId: "user-outsider",
        frequency: "DAILY",
      });

      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith(
        "user-outsider",
        "household-123",
      );
      expect(ChoreRepo.create).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Assigned user does not belong to this household",
      });
    });

    it("should succeed when assigned user belongs to the household", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);

      const mockChore = {
        choreId: "chore-1",
        description: "Wash dishes",
        householdId: "household-123",
        assignedToId: "user-member",
        frequency: "DAILY",
        nextDue: new Date(),
        completed: false,
      };

      vi.mocked(ChoreRepo.create).mockResolvedValue(mockChore as any);

      const result = await ChoreService.add({
        description: "Wash dishes",
        householdId: "household-123",
        assignedToId: "user-member",
        frequency: "DAILY",
      });

      expect(ChoreRepo.create).toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.CREATED,
        data: mockChore,
      });
    });
  });

  describe("completeChore / update", () => {
    it("should reject when chore not found", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue(null);

      const result = await ChoreService.completeChore(
        { choreId: "nonexistent" },
        "user-1",
      );

      expect(result).toMatchObject({
        status: StatusCodes.NOT_FOUND,
        message: "Chore not found",
      });
    });

    it("should reject with 403 when user does not belong to the chore's household", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", completed: true },
        "user-outsider",
      );

      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith(
        "user-outsider",
        "household-123",
      );
      expect(ChoreRepo.update).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: "You do not belong to this household",
      });
    });

    it("should allow the chore owner to update their duty", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        role: Role.MEMBER,
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-1",
        completed: true,
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).toHaveBeenCalled();
      expect(result).toMatchObject({ status: StatusCodes.ACCEPTED });
    });

    it("should reject a household member who does not own the chore", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "another-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        role: Role.MEMBER,
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message:
          "Only the chore owner or a household admin can update this duty",
      });
    });

    it("should reject updates to unassigned chores from non-admin members", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: null,
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        role: Role.MEMBER,
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).not.toHaveBeenCalled();
      expect(result).toMatchObject({ status: StatusCodes.FORBIDDEN });
    });

    it("should allow a household admin to update another member's chore", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "another-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-admin",
        role: Role.ADMIN,
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-1",
        completed: true,
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", completed: true },
        "admin-user",
      );

      expect(ChoreRepo.update).toHaveBeenCalled();
      expect(result).toMatchObject({ status: StatusCodes.ACCEPTED });
    });

    it("should reject assigning a chore to someone outside the household", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser)
        .mockResolvedValueOnce({
          householdMemberId: "hm-1",
          role: Role.MEMBER,
        } as any)
        .mockResolvedValueOnce(null);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", assignedToId: "user-outsider" },
        "user-member",
      );

      expect(ChoreRepo.update).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Assigned user does not belong to this household",
      });
    });

    it("should succeed and unstamp chore when completed is false", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        role: Role.MEMBER,
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-1",
        completed: false,
        completedAt: null,
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-1", completed: false },
        "user-member",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-1",
          completed: false,
        }),
      );
      expect(ActivityService.removeChoreActivity).toHaveBeenCalledWith(
        "household-123",
        "chore-1",
        undefined,
      );
      expect(result).toMatchObject({
        status: StatusCodes.ACCEPTED,
      });
      expect(result.data).toMatchObject({
        completed: false,
        completedAt: null,
      });
    });

    it("should roll over daily chore to next day, keep completed false, and append immutable activity history", async () => {
      const initialDue = new Date("2026-12-15T10:00:00.000Z");
      const expectedNextDue = new Date(initialDue);
      expectedNextDue.setDate(expectedNextDue.getDate() + 1);

      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-daily",
        description: "Wipe counters",
        frequency: "Daily",
        priority: "MEDIUM",
        nextDue: initialDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-daily",
        description: "Wipe counters",
        frequency: "Daily",
        priority: "MEDIUM",
        nextDue: expectedNextDue,
        completed: false,
        completedAt: new Date("2026-12-15T12:00:00.000Z"),
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-daily", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-daily",
          completed: false,
          nextDue: expectedNextDue,
          completedAt: expect.any(Date),
        }),
      );
      expect(ActivityService.removeChoreActivity).not.toHaveBeenCalled();
      expect(ActivityService.logActivity).toHaveBeenCalledWith(
        expect.objectContaining({
          householdId: "household-123",
          userId: "user-member",
          metadata: expect.objectContaining({
            choreId: "chore-daily",
            rolledOver: true,
            cycleDueDate: initialDue.toISOString(),
            nextDueDate: expectedNextDue.toISOString(),
          }),
        }),
      );
      expect(result).toMatchObject({
        status: StatusCodes.ACCEPTED,
        message: "Chore Completed & Rolled Over",
        data: {
          completed: false,
          nextDue: expectedNextDue,
          rolledOver: true,
          karmaEarned: 15,
        },
      });
    });

    it("should roll over weekly chore by 7 days and monthly chore by 1 month", async () => {
      const weeklyDue = new Date("2026-12-15T10:00:00.000Z");
      const expectedWeeklyDue = new Date(weeklyDue);
      expectedWeeklyDue.setDate(expectedWeeklyDue.getDate() + 7);

      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-weekly",
        description: "Take out trash",
        frequency: "weekly",
        priority: "HIGH",
        nextDue: weeklyDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-weekly",
        description: "Take out trash",
        frequency: "weekly",
        priority: "HIGH",
        nextDue: expectedWeeklyDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);

      const weeklyRes = await ChoreService.completeChore(
        { choreId: "chore-weekly", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-weekly",
          completed: false,
          nextDue: expectedWeeklyDue,
        }),
      );
      expect(weeklyRes.data?.rolledOver).toBe(true);
      expect(weeklyRes.data?.karmaEarned).toBe(30);

      vi.clearAllMocks();
      const monthlyDue = new Date("2026-12-15T10:00:00.000Z");
      const expectedMonthlyDue = new Date(monthlyDue);
      expectedMonthlyDue.setMonth(expectedMonthlyDue.getMonth() + 1);

      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-monthly",
        description: "Deep clean fridge",
        frequency: "monthly",
        priority: "LOW",
        nextDue: monthlyDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-monthly",
        description: "Deep clean fridge",
        frequency: "monthly",
        priority: "LOW",
        nextDue: expectedMonthlyDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);

      const monthlyRes = await ChoreService.completeChore(
        { choreId: "chore-monthly", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-monthly",
          completed: false,
          nextDue: expectedMonthlyDue,
        }),
      );
      expect(monthlyRes.data?.rolledOver).toBe(true);
      expect(monthlyRes.data?.karmaEarned).toBe(15);
    });

    it("should keep completed: true and deduplicate activity for one-off chores (frequency: once)", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-once",
        description: "Assemble bookshelf",
        frequency: "once",
        priority: "MEDIUM",
        nextDue: new Date("2026-12-15T10:00:00.000Z"),
        completed: false,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-once",
        description: "Assemble bookshelf",
        frequency: "once",
        priority: "MEDIUM",
        completed: true,
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-once", completed: true },
        "user-member",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-once",
          completed: true,
        }),
      );
      expect(ActivityService.removeChoreActivity).toHaveBeenCalled();
      expect(ActivityService.logActivity).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: expect.objectContaining({
            choreId: "chore-once",
            rolledOver: false,
          }),
        }),
      );
      expect(result.data).toMatchObject({
        completed: true,
        rolledOver: false,
      });
    });

    it("should rotate assignee to the next household member when rotateAssignee is true", async () => {
      const initialDue = new Date("2026-12-15T10:00:00.000Z");
      const expectedNextDue = new Date(initialDue);
      expectedNextDue.setDate(expectedNextDue.getDate() + 7);

      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-rotate",
        description: "Mop hallway",
        frequency: "weekly",
        priority: "MEDIUM",
        nextDue: initialDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "u-1",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(HouseholdMemberRepo.getByHouseholdId).mockResolvedValue([
        { userId: "u-1" },
        { userId: "u-2" },
        { userId: "u-3" },
      ] as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-rotate",
        description: "Mop hallway",
        frequency: "weekly",
        priority: "MEDIUM",
        nextDue: expectedNextDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "u-2",
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-rotate", completed: true, rotateAssignee: true },
        "u-1",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-rotate",
          assignedToId: "u-2",
          completed: false,
          nextDue: expectedNextDue,
        }),
      );
      expect(result.data?.assignedToId).toBe("u-2");
    });

    it("should revert only the latest completion and restore cycleDueDate when unstamping a recurring chore", async () => {
      const originalCycleDue = new Date("2026-12-15T10:00:00.000Z");
      const rolledNextDue = new Date("2026-12-22T10:00:00.000Z");

      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-weekly-unstamp",
        description: "Take out trash",
        frequency: "weekly",
        priority: "MEDIUM",
        nextDue: rolledNextDue,
        completed: false,
        completedAt: new Date("2026-12-15T12:00:00.000Z"),
        householdId: "household-123",
        assignedToId: "u-1",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(ActivityService.revertLatestChoreCompletion).mockResolvedValue({
        reverted: true,
        cycleDueDate: originalCycleDue,
        rolledOver: true,
      });
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-weekly-unstamp",
        description: "Take out trash",
        frequency: "weekly",
        priority: "MEDIUM",
        nextDue: originalCycleDue,
        completed: false,
        completedAt: null,
        householdId: "household-123",
        assignedToId: "u-1",
      } as any);

      const result = await ChoreService.completeChore(
        { choreId: "chore-weekly-unstamp", completed: false },
        "u-1",
      );

      expect(ActivityService.revertLatestChoreCompletion).toHaveBeenCalledWith(
        "household-123",
        "chore-weekly-unstamp",
      );
      expect(ActivityService.removeChoreActivity).not.toHaveBeenCalled();
      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-weekly-unstamp",
          completed: false,
          completedAt: null,
          nextDue: originalCycleDue,
        }),
      );
      expect(result.status).toBe(StatusCodes.ACCEPTED);
      expect(result.data?.nextDue).toEqual(originalCycleDue);
    });

    it("should fall back to getPreviousDueDate when unstamping a recurring chore without cycleDueDate metadata", async () => {
      const rolledNextDue = new Date("2026-12-16T10:00:00.000Z");
      const expectedPreviousDue = new Date("2026-12-15T10:00:00.000Z");

      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-daily-unstamp",
        description: "Wipe counters",
        frequency: "daily",
        priority: "MEDIUM",
        nextDue: rolledNextDue,
        completed: false,
        householdId: "household-123",
        assignedToId: "u-1",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(ActivityService.revertLatestChoreCompletion).mockResolvedValue({
        reverted: true,
        cycleDueDate: null,
        rolledOver: true,
      });
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: "chore-daily-unstamp",
        nextDue: expectedPreviousDue,
        completed: false,
        completedAt: null,
        householdId: "household-123",
      } as any);

      await ChoreService.completeChore(
        { choreId: "chore-daily-unstamp", completed: false },
        "u-1",
      );

      expect(ChoreRepo.update).toHaveBeenCalledWith(
        expect.objectContaining({
          choreId: "chore-daily-unstamp",
          completed: false,
          completedAt: null,
          nextDue: expectedPreviousDue,
        }),
      );
    });
  });

  describe("delete", () => {
    it("should reject with 403 when user does not belong to the chore's household", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.delete("chore-1", "user-outsider");

      expect(ChoreRepo.delete).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: "You do not belong to this household",
      });
    });

    it("should reject deletion by another household member", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "another-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        role: Role.MEMBER,
      } as any);

      const result = await ChoreService.delete("chore-1", "user-member");

      expect(ChoreRepo.delete).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message:
          "Only the chore owner or a household admin can delete this duty",
      });
    });

    it("should succeed when user belongs to the chore's household", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "chore-1",
        householdId: "household-123",
        assignedToId: "user-member",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
        role: Role.MEMBER,
      } as any);
      vi.mocked(ChoreRepo.delete).mockResolvedValue({} as any);

      const result = await ChoreService.delete("chore-1", "user-member");

      expect(ChoreRepo.delete).toHaveBeenCalledWith("chore-1");
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        message: "Chore Deleted",
      });
    });
  });

  describe("getPunchcardMetrics", () => {
    it("should reject with 403 when user is not a household member", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.getPunchcardMetrics(
        "household-123",
        "user-outsider",
      );

      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: "You do not belong to this household",
      });
    });

    it("should return calculated streak, rhythm, and karma when authorized", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);

      const now = new Date();
      const mockChores = [
        {
          choreId: "c-1",
          description: "Clean Stove",
          priority: "HIGH",
          frequency: "weekly",
          assignedToId: "u-1",
          completed: false,
          nextDue: new Date(),
          assignedTo: { userId: "u-1", name: "Alex" },
        },
        {
          choreId: "c-2",
          description: "Take out Trash",
          priority: "LOW",
          frequency: "daily",
          assignedToId: "u-2",
          completed: true,
          completedAt: new Date(now.getTime() - 60_000),
          nextDue: now,
          assignedTo: { userId: "u-2", name: "Sam" },
        },
        {
          choreId: "c-3",
          description: "Clean Sink",
          priority: "LOW",
          frequency: "daily",
          assignedToId: "u-1",
          completed: true,
          completedAt: now,
          nextDue: now,
          assignedTo: { userId: "u-1", name: "Alex" },
        },
      ];

      vi.mocked(ChoreRepo.getByHousehold).mockResolvedValue(mockChores as any);

      const result = await ChoreService.getPunchcardMetrics(
        "household-123",
        "u-1",
      );

      expect(result.status).toBe(StatusCodes.OK);
      expect(result.data).toBeDefined();
      expect(result.data).toMatchObject({
        streak: { streakDays: expect.any(Number) },
        rhythm: {
          totalCount: 3,
          completedCount: 2,
          weekDays: expect.any(Array),
        },
        activeChore: { karma: 30 },
        recentCompletedChore: { choreId: "c-3" },
      });
      expect(result.data).toHaveProperty("rhythm.weekDays.length", 7);
    });

    it("should credit rolled-over recurring completion activities in streak, rhythm, and recentCompletedChore", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);

      const now = new Date();
      const nextWeek = new Date(now);
      nextWeek.setDate(nextWeek.getDate() + 7);

      vi.mocked(ChoreRepo.getByHousehold).mockResolvedValue([
        {
          choreId: "c-rec",
          description: "Take out Trash",
          priority: "HIGH",
          frequency: "weekly",
          completed: false,
          completedAt: now,
          nextDue: nextWeek,
          assignedToId: "u-1",
          assignedTo: { userId: "u-1", name: "Alex" },
        },
      ] as any);

      vi.mocked(ActivityService.getRecentChoreCompletions).mockResolvedValue([
        {
          activityId: "act-rec-1",
          householdId: "household-123",
          userId: "u-1",
          type: "CHORE_COMPLETED",
          title: "stamped Take out Trash",
          description: "+30 House Karma awarded",
          createdAt: now,
          user: { userId: "u-1", name: "Alex", email: "alex@roommate.dev" },
          metadata: {
            choreId: "c-rec",
            choreDescription: "Take out Trash",
            frequency: "weekly",
            karma: 30,
            rolledOver: true,
          },
        },
      ] as any);

      const result = await ChoreService.getPunchcardMetrics(
        "household-123",
        "u-1",
      );

      expect(result.status).toBe(StatusCodes.OK);
      expect(result.data?.streak.streakDays).toBeGreaterThanOrEqual(1);
      expect(result.data?.rhythm.completedCount).toBeGreaterThanOrEqual(1);
      expect(result.data?.recentCompletedChore).toMatchObject({
        choreId: "c-rec",
        description: "Take out Trash",
        karma: 30,
        rolledOver: true,
      });
    });
  });

  describe("nudgeChore", () => {
    it("should reject when chore does not exist", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue(null);

      const result = await ChoreService.nudgeChore("nonexistent", "u-1");

      expect(result).toMatchObject({
        status: StatusCodes.NOT_FOUND,
        message: "Chore not found",
      });
    });

    it("should reject when user is not in the chore household", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "c-1",
        householdId: "h-1",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.nudgeChore("c-1", "user-outsider");

      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
      });
    });

    it("should reject when chore is already completed", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "c-1",
        householdId: "h-1",
        completed: true,
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);

      const result = await ChoreService.nudgeChore("c-1", "u-1");

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "This chore has already been completed",
      });
    });

    it("should reject when user nudges their own chore", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "c-1",
        householdId: "h-1",
        completed: false,
        assignedToId: "u-1",
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);

      const result = await ChoreService.nudgeChore("c-1", "u-1");

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Cannot send a nudge for your own assigned chore",
      });
    });

    it("should succeed and return nudge confirmation when valid", async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: "c-1",
        householdId: "h-1",
        completed: false,
        assignedToId: "u-2",
        assignedTo: { userId: "u-2", name: "Taylor" },
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);

      const result = await ChoreService.nudgeChore("c-1", "u-1");

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: {
          choreId: "c-1",
          assignedTo: { userId: "u-2", name: "Taylor" },
        },
      });
    });
  });
});
