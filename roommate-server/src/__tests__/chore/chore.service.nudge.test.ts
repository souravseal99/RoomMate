import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ChoreService } from '@src/chore/chore.service';
import { ChoreRepo } from '@src/chore/chore.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { ActivityService } from '@src/activities/activity.service';
import { NotificationService } from '@src/notifications/notification.service';
import { StatusCodes } from 'http-status-codes';
import { Role } from '@generated/prisma/client';

vi.mock('@src/chore/chore.repo');
vi.mock('@src/household-members/householdMember.repo');
vi.mock('@src/activities/activity.service', () => ({
  ActivityService: {
    logActivity: vi.fn().mockResolvedValue({}),
    removeChoreActivity: vi.fn().mockResolvedValue({ count: 1 }),
  },
}));
vi.mock('@src/notifications/notification.service', () => ({
  NotificationService: {
    notifyUser: vi.fn().mockResolvedValue({ created: true }),
    notifyHousehold: vi.fn().mockResolvedValue(undefined),
    dissolveChoreNotifications: vi.fn().mockResolvedValue(0),
    createNudgeWithDailyLimit: vi.fn().mockResolvedValue({
      allowed: true,
      lastNudgedAt: '2026-12-29T08:00:00.000Z',
      nextAllowedAt: '2026-12-30T08:00:00.000Z',
    }),
  },
}));

describe('ChoreService Authorization & Boundary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getPunchcardMetrics', () => {
    it('should reject with 403 when user is not a household member', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.getPunchcardMetrics('household-123', 'user-outsider');

      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: 'You do not belong to this household',
      });
    });

    it('should return calculated streak, rhythm, and karma when authorized', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);

      const now = new Date();
      const mockChores = [
        {
          choreId: 'c-1',
          description: 'Clean Stove',
          priority: 'HIGH',
          frequency: 'weekly',
          assignedToId: 'u-1',
          completed: false,
          nextDue: new Date(),
          assignedTo: { userId: 'u-1', name: 'Alex' },
        },
        {
          choreId: 'c-2',
          description: 'Take out Trash',
          priority: 'LOW',
          frequency: 'daily',
          assignedToId: 'u-2',
          completed: true,
          completedAt: new Date(now.getTime() - 60_000),
          nextDue: now,
          assignedTo: { userId: 'u-2', name: 'Sam' },
        },
        {
          choreId: 'c-3',
          description: 'Clean Sink',
          priority: 'LOW',
          frequency: 'daily',
          assignedToId: 'u-1',
          completed: true,
          completedAt: now,
          nextDue: now,
          assignedTo: { userId: 'u-1', name: 'Alex' },
        },
      ];

      vi.mocked(ChoreRepo.getByHousehold).mockResolvedValue(mockChores as any);

      const result = await ChoreService.getPunchcardMetrics('household-123', 'u-1');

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
        recentCompletedChore: { choreId: 'c-3' },
      });
      expect(result.data).toHaveProperty('rhythm.weekDays.length', 7);
    });
  });

  describe('nudgeChore', () => {
    it('should reject when chore does not exist', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue(null);

      const result = await ChoreService.nudgeChore('nonexistent', 'u-1');

      expect(result).toMatchObject({
        status: StatusCodes.NOT_FOUND,
        message: 'Chore not found',
      });
    });

    it('should reject when user is not in the chore household', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: 'c-1',
        householdId: 'h-1',
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

      const result = await ChoreService.nudgeChore('c-1', 'user-outsider');

      expect(result).toMatchObject({
        status: StatusCodes.FORBIDDEN,
      });
    });

    it('should reject when chore is already completed', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: 'c-1',
        householdId: 'h-1',
        completed: true,
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);

      const result = await ChoreService.nudgeChore('c-1', 'u-1');

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: 'This chore has already been completed',
      });
    });

    it('should reject when user nudges their own chore', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: 'c-1',
        householdId: 'h-1',
        completed: false,
        assignedToId: 'u-1',
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);

      const result = await ChoreService.nudgeChore('c-1', 'u-1');

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: 'Cannot send a nudge for your own assigned chore',
      });
    });

    it('should succeed and return nudge confirmation when valid', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: 'c-1',
        householdId: 'h-1',
        completed: false,
        assignedToId: 'u-2',
        assignedTo: { userId: 'u-2', name: 'Taylor' },
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);

      const result = await ChoreService.nudgeChore('c-1', 'u-1');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: {
          choreId: 'c-1',
          assignedTo: { userId: 'u-2', name: 'Taylor' },
        },
      });
    });
  });

  describe('Phase 1 Idempotency & Notifications (CB1-CB3)', () => {
    it('does not log duplicate activity when completing an already-completed ONCE chore (CB1)', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: 'c-once-done',
        householdId: 'h-1',
        assignedToId: 'u-1',
        description: 'Pay deposit',
        frequency: 'ONCE',
        completed: true,
        nextDue: new Date('2026-12-29T00:00:00.000Z'),
        priority: 'MEDIUM',
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
        role: Role.MEMBER,
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: 'c-once-done',
        householdId: 'h-1',
        assignedToId: 'u-1',
        description: 'Pay deposit',
        frequency: 'ONCE',
        completed: true,
        nextDue: new Date('2026-12-29T00:00:00.000Z'),
        priority: 'MEDIUM',
      } as any);

      const res = await ChoreService.completeChore(
        { choreId: 'c-once-done', completed: true },
        'u-1'
      );

      expect(res.status).toBe(StatusCodes.ACCEPTED);
      expect(ActivityService.removeChoreActivity).not.toHaveBeenCalled();
      expect(ActivityService.logActivity).not.toHaveBeenCalled();
      expect(NotificationService.dissolveChoreNotifications).not.toHaveBeenCalled();
    });

    it('dissolves chore notifications when completing a pending chore (CB2)', async () => {
      vi.mocked(ChoreRepo.getChoreWithUser).mockResolvedValue({
        choreId: 'c-pending',
        householdId: 'h-1',
        assignedToId: 'u-1',
        description: 'Mop kitchen',
        frequency: 'ONCE',
        completed: false,
        nextDue: new Date('2026-12-29T00:00:00.000Z'),
        priority: 'LOW',
      } as any);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
        role: Role.MEMBER,
      } as any);
      vi.mocked(ChoreRepo.update).mockResolvedValue({
        choreId: 'c-pending',
        householdId: 'h-1',
        assignedToId: 'u-1',
        description: 'Mop kitchen',
        frequency: 'ONCE',
        completed: true,
        nextDue: new Date('2026-12-29T00:00:00.000Z'),
        priority: 'LOW',
      } as any);

      const res = await ChoreService.completeChore(
        { choreId: 'c-pending', completed: true },
        'u-1'
      );

      expect(res.status).toBe(StatusCodes.ACCEPTED);
      expect(NotificationService.dissolveChoreNotifications).toHaveBeenCalledWith(
        'h-1',
        'c-pending'
      );
    });

    it('notifies assignee when assigned to another member, but skips self-notification (CB3)', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      vi.mocked(ChoreRepo.create).mockResolvedValue({
        choreId: 'c-assign-1',
        description: 'Take trash out',
        householdId: 'h-1',
        assignedToId: 'u-2',
        frequency: 'ONCE',
        completed: false,
      } as any);

      await ChoreService.add(
        {
          description: 'Take trash out',
          householdId: 'h-1',
          assignedToId: 'u-2',
          frequency: 'ONCE',
        },
        'u-1'
      );
      expect(NotificationService.notifyUser).toHaveBeenCalledTimes(1);

      vi.clearAllMocks();
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
      } as any);
      vi.mocked(ChoreRepo.create).mockResolvedValue({
        choreId: 'c-assign-2',
        description: 'Self chore',
        householdId: 'h-1',
        assignedToId: 'u-1',
        frequency: 'ONCE',
        completed: false,
      } as any);

      await ChoreService.add(
        { description: 'Self chore', householdId: 'h-1', assignedToId: 'u-1', frequency: 'ONCE' },
        'u-1'
      );
      expect(NotificationService.notifyUser).not.toHaveBeenCalled();
    });
  });
});
