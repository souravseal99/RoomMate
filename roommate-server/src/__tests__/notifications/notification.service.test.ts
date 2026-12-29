import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationType } from '@generated/prisma/client';
import { NotificationService } from '@src/notifications/notification.service';
import { NotificationRepo } from '@src/notifications/notification.repo';
import { authorizeHouseholdMember } from '@src/common/utils/householdAuth';
import { EventEmitterBroker, notificationBroker } from '@src/notifications/notification.broker';
import {
  buildChoreNudgeKey,
  buildPaymentNudgeKey,
  NUDGE_COOLDOWN_MS,
} from '@src/notifications/notification.types';

vi.mock('@src/notifications/notification.repo', () => ({
  NotificationRepo: {
    createOne: vi.fn(),
    createMany: vi.fn(),
    findByDedupeKey: vi.fn(),
    listForUser: vi.fn(),
    unreadCount: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    pruneOldRead: vi.fn(),
    findByIdForUser: vi.fn(),
    deleteByIdForUser: vi.fn(),
    deleteChoreNotifications: vi.fn(),
    getHouseholdRecipients: vi.fn(),
  },
}));

vi.mock('@src/common/utils/householdAuth', () => ({
  authorizeHouseholdMember: vi.fn().mockResolvedValue({ authorized: true }),
}));

describe('EventEmitterBroker', () => {
  it('delivers published notification events only to subscribed user and unsubscribes cleanly', () => {
    const broker = new EventEmitterBroker();
    const userA = vi.fn();
    const userB = vi.fn();

    const unsubA = broker.subscribe('user-a', userA);
    broker.subscribe('user-b', userB);
    expect(broker.getActiveClientCount()).toBe(2);

    broker.publish({
      notificationId: 'n-1',
      userId: 'user-a',
      householdId: 'h-1',
      actorId: 'user-b',
      type: NotificationType.CHORE_NUDGE,
      title: 'Duty reminder',
      body: 'Take out trash',
      metadata: {},
      readAt: null,
      createdAt: new Date().toISOString(),
    });

    expect(userA).toHaveBeenCalledTimes(1);
    expect(userB).not.toHaveBeenCalled();

    unsubA();
    unsubA(); // idempotent unsubscribe
    expect(broker.getActiveClientCount()).toBe(1);
  });
});

describe('NotificationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fans out via createMany excluding actor and respecting User.preferences toggles', async () => {
    vi.mocked(NotificationRepo.getHouseholdRecipients).mockResolvedValue([
      { userId: 'user-2', user: { preferences: { notifications: { expenseAdded: true } } } },
      { userId: 'user-3', user: { preferences: { notifications: { expenseAdded: false } } } },
      { userId: 'user-4', user: { preferences: {} } },
    ] as never);
    vi.mocked(NotificationRepo.createMany).mockResolvedValue({ count: 2 } as never);

    const publishSpy = vi.spyOn(notificationBroker, 'publish');

    await NotificationService.notifyHousehold({
      householdId: 'h-1',
      actorId: 'user-1',
      type: NotificationType.EXPENSE_ADDED,
      title: 'New shared expense',
      body: 'Milk (50.00)',
      prefKey: 'expenseAdded',
    });

    expect(NotificationRepo.getHouseholdRecipients).toHaveBeenCalledWith('h-1', 'user-1');
    expect(NotificationRepo.createMany).toHaveBeenCalledTimes(1);
    const createdArgs = vi.mocked(NotificationRepo.createMany).mock.calls[0][0];
    expect(createdArgs.map((item) => item.userId)).toEqual(['user-2', 'user-4']);
    expect(publishSpy).toHaveBeenCalledTimes(2);
  });

  it('allows first nudge of the day and returns timestamps', async () => {
    const now = new Date('2026-12-29T08:00:00.000Z');
    vi.mocked(NotificationRepo.findByDedupeKey).mockResolvedValue(null);
    vi.mocked(NotificationRepo.createOne).mockResolvedValue({
      notificationId: 'n-10',
      userId: 'user-b',
      householdId: 'h-1',
      actorId: 'user-a',
      type: NotificationType.CHORE_NUDGE,
      title: 'Duty reminder',
      body: 'Nudge',
      metadata: {},
      dedupeKey: buildChoreNudgeKey('c-1', 'user-a', now),
      readAt: null,
      createdAt: now,
    } as never);

    const res = await NotificationService.createNudgeWithDailyLimit({
      userId: 'user-b',
      householdId: 'h-1',
      actorId: 'user-a',
      type: NotificationType.CHORE_NUDGE,
      title: 'Duty reminder',
      body: 'Nudge',
      dedupeKey: buildChoreNudgeKey('c-1', 'user-a', now),
    });

    expect(res.allowed).toBe(true);
    expect(res.lastNudgedAt).toBe(now.toISOString());
    expect(res.nextAllowedAt).toBe(new Date(now.getTime() + NUDGE_COOLDOWN_MS).toISOString());
  });

  it('blocks repeat nudge on same day and returns lastNudgedAt & nextAllowedAt', async () => {
    const firstNudgeAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
    vi.mocked(NotificationRepo.findByDedupeKey).mockResolvedValue({
      notificationId: 'n-existing',
      createdAt: firstNudgeAt,
    } as never);

    const res = await NotificationService.createNudgeWithDailyLimit({
      userId: 'user-b',
      householdId: 'h-1',
      actorId: 'user-a',
      type: NotificationType.PAYMENT_NUDGE,
      title: 'Payment reminder',
      body: 'Pay share',
      dedupeKey: buildPaymentNudgeKey('h-1', 'user-b', 'user-a'),
    });

    expect(res.allowed).toBe(false);
    expect(res.lastNudgedAt).toBe(firstNudgeAt.toISOString());
    expect(res.nextAllowedAt).toBe(
      new Date(firstNudgeAt.getTime() + NUDGE_COOLDOWN_MS).toISOString()
    );
    expect(res.retryAfterSeconds).toBeGreaterThan(0);
    expect(NotificationRepo.createOne).not.toHaveBeenCalled();
  });

  it('handles concurrent P2002 unique-key race gracefully as cooldown block', async () => {
    const winnerTime = new Date(Date.now() - 10_000);
    vi.mocked(NotificationRepo.findByDedupeKey)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ notificationId: 'n-winner', createdAt: winnerTime } as never);
    vi.mocked(NotificationRepo.createOne).mockRejectedValue({ code: 'P2002' });

    const res = await NotificationService.createNudgeWithDailyLimit({
      userId: 'user-b',
      householdId: 'h-1',
      actorId: 'user-a',
      type: NotificationType.CHORE_NUDGE,
      title: 'Duty reminder',
      body: 'Nudge',
      dedupeKey: 'nudge:chore:c-1:user-a:2026-12-29',
    });

    expect(res.allowed).toBe(false);
    expect(res.lastNudgedAt).toBe(winnerTime.toISOString());
  });

  it('prunes read notifications older than retention window', async () => {
    vi.mocked(NotificationRepo.pruneOldRead).mockResolvedValue({ count: 7 } as never);
    const deleted = await NotificationService.pruneOldRead(30);
    expect(deleted).toBe(7);
    expect(NotificationRepo.pruneOldRead).toHaveBeenCalledTimes(1);
  });

  it('blocks manual deletion of sticky nudge notifications', async () => {
    vi.mocked(NotificationRepo.findByIdForUser).mockResolvedValue({
      notificationId: 'n-sticky',
      type: NotificationType.CHORE_NUDGE,
    } as never);

    const res = await NotificationService.deleteForUser('n-sticky', 'user-a');
    expect(res.status).toBe(400);
    expect(NotificationRepo.deleteByIdForUser).not.toHaveBeenCalled();
  });

  it('deletes regular notifications scoped to owner and updates unread count', async () => {
    vi.mocked(NotificationRepo.findByIdForUser).mockResolvedValue({
      notificationId: 'n-exp',
      type: NotificationType.EXPENSE_ADDED,
    } as never);
    vi.mocked(NotificationRepo.deleteByIdForUser).mockResolvedValue({ count: 1 } as never);
    vi.mocked(NotificationRepo.unreadCount).mockResolvedValue(2);

    const res = await NotificationService.deleteForUser('n-exp', 'user-a');
    expect(res.status).toBe(200);
    expect(NotificationRepo.deleteByIdForUser).toHaveBeenCalledWith('n-exp', 'user-a');
    expect(res.data?.unreadCount).toBe(2);
  });

  it('dissolves chore notifications when a chore completes', async () => {
    vi.mocked(NotificationRepo.deleteChoreNotifications).mockResolvedValue({ count: 3 } as never);
    const count = await NotificationService.dissolveChoreNotifications('h-1', 'c-1');
    expect(count).toBe(3);
    expect(NotificationRepo.deleteChoreNotifications).toHaveBeenCalledWith('h-1', 'c-1');
  });

  it('rejects self-nudge with 400 without creating a notification (B2)', async () => {
    const res = await NotificationService.sendPaymentNudge({
      householdId: 'h-1',
      actorId: 'user-a',
      recipientId: 'user-a',
      amount: 75,
    });

    expect(res.status).toBe(400);
    expect(NotificationRepo.createOne).not.toHaveBeenCalled();
  });

  it('rejects payment nudge with 403 when sender is not in the household (B1)', async () => {
    vi.mocked(authorizeHouseholdMember).mockResolvedValueOnce({
      authorized: false,
      error: { status: 403, message: 'Forbidden', data: null },
    } as never);

    const res = await NotificationService.sendPaymentNudge({
      householdId: 'h-other',
      actorId: 'user-a',
      recipientId: 'user-b',
      amount: 75,
    });

    expect(res.status).toBe(403);
    expect(NotificationRepo.createOne).not.toHaveBeenCalled();
  });

  it('rejects payment nudge with 403 when recipient is not in the household (B1)', async () => {
    vi.mocked(authorizeHouseholdMember)
      .mockResolvedValueOnce({ authorized: true } as never)
      .mockResolvedValueOnce({
        authorized: false,
        error: { status: 403, message: 'Forbidden', data: null },
      } as never);

    const res = await NotificationService.sendPaymentNudge({
      householdId: 'h-1',
      actorId: 'user-a',
      recipientId: 'user-outsider',
      amount: 75,
    });

    expect(res.status).toBe(403);
    expect(NotificationRepo.createOne).not.toHaveBeenCalled();
  });

  it('returns 404 when trying to delete another user notification (B3)', async () => {
    vi.mocked(NotificationRepo.findByIdForUser).mockResolvedValue(null);

    const res = await NotificationService.deleteForUser('n-belongs-to-b', 'user-a');

    expect(res.status).toBe(404);
    expect(NotificationRepo.deleteByIdForUser).not.toHaveBeenCalled();
  });
});
