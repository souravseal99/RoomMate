import { StatusCodes } from 'http-status-codes';
import { NotificationType, type Prisma } from '@generated/prisma/client';
import { ApiResponse } from '@common/utils/ApiResponse';
import { createModuleLogger } from '@common/utils/logger';
import { authorizeHouseholdMember } from '@common/utils/householdAuth';
import { NotificationRepo } from '@src/notifications/notification.repo';
import { notificationBroker } from '@src/notifications/notification.broker';
import {
  buildPaymentNudgeKey,
  DEFAULT_NOTIFICATION_LIMIT,
  MAX_NOTIFICATION_LIMIT,
  NOTIFICATION_RETENTION_DAYS,
  NUDGE_COOLDOWN_MS,
  type CreateNotificationInput,
  type NotificationPrefKey,
  type NotificationPushEvent,
} from '@src/notifications/notification.types';

const logger = createModuleLogger('notifications');

function isPreferenceEnabled(preferences: unknown, prefKey?: NotificationPrefKey): boolean {
  if (!prefKey) return true;
  if (!preferences || typeof preferences !== 'object') return true;
  const prefs = preferences as { notifications?: Record<string, unknown> };
  const value = prefs.notifications?.[prefKey];
  return value !== false;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}

function toPushEvent(row: {
  notificationId: string;
  userId: string;
  householdId: string;
  actorId: string | null;
  type: NotificationType;
  title: string;
  body: string;
  metadata: Prisma.JsonValue;
  readAt: Date | null;
  createdAt: Date;
}): NotificationPushEvent {
  return {
    notificationId: row.notificationId,
    userId: row.userId,
    householdId: row.householdId,
    actorId: row.actorId,
    type: row.type,
    title: row.title,
    body: row.body,
    metadata: row.metadata,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export interface NudgeCooldownResult {
  allowed: boolean;
  lastNudgedAt?: string;
  nextAllowedAt?: string;
  retryAfterSeconds?: number;
}

export function isStickyNotificationType(type: NotificationType): boolean {
  return type === NotificationType.CHORE_NUDGE || type === NotificationType.PAYMENT_NUDGE;
}

export class NotificationService {
  static async listForUser(userId: string, requestedLimit?: number) {
    const safeLimit = Math.min(
      Math.max(
        1,
        Number.isFinite(requestedLimit) ? Number(requestedLimit) : DEFAULT_NOTIFICATION_LIMIT
      ),
      MAX_NOTIFICATION_LIMIT
    );

    const [items, unreadCount] = await Promise.all([
      NotificationRepo.listForUser(userId, safeLimit),
      NotificationRepo.unreadCount(userId),
    ]);

    return ApiResponse.success(
      {
        items: items.map(toPushEvent),
        unreadCount,
      },
      'Notifications retrieved'
    );
  }

  static async markRead(notificationId: string, userId: string) {
    await NotificationRepo.markRead(notificationId, userId);
    const unreadCount = await NotificationRepo.unreadCount(userId);
    return ApiResponse.success({ notificationId, unreadCount }, 'Notification marked as read');
  }

  static async markAllRead(userId: string) {
    const result = await NotificationRepo.markAllRead(userId);
    return ApiResponse.success(
      { updatedCount: result.count, unreadCount: 0 },
      'All notifications marked as read'
    );
  }

  /**
   * Persist-first, push-second fan-out to all household members except the actor.
   * Respects each recipient's existing User.preferences.notifications toggles.
   */
  static async notifyHousehold(params: {
    householdId: string;
    actorId: string;
    type: NotificationType;
    title: string;
    body: string;
    metadata?: Prisma.InputJsonValue;
    prefKey?: NotificationPrefKey;
  }): Promise<void> {
    try {
      const recipients = await NotificationRepo.getHouseholdRecipients(
        params.householdId,
        params.actorId
      );

      const eligible = recipients.filter((r) =>
        isPreferenceEnabled(r.user?.preferences, params.prefKey)
      );
      if (eligible.length === 0) return;

      const inputs: CreateNotificationInput[] = eligible.map((r) => ({
        userId: r.userId,
        householdId: params.householdId,
        actorId: params.actorId,
        type: params.type,
        title: params.title,
        body: params.body,
        metadata: params.metadata ?? {},
      }));

      await NotificationRepo.createMany(inputs);

      const nowIso = new Date().toISOString();
      for (const input of inputs) {
        notificationBroker.publish({
          notificationId: `pending-${Date.now()}-${input.userId}`,
          userId: input.userId,
          householdId: input.householdId,
          actorId: input.actorId ?? null,
          type: input.type,
          title: input.title,
          body: input.body,
          metadata: (input.metadata ?? {}) as Prisma.JsonValue,
          readAt: null,
          createdAt: nowIso,
        });
      }
    } catch (error) {
      logger.warn(
        { err: error, householdId: params.householdId, type: params.type },
        'Failed to fan-out notification'
      );
    }
  }

  static async notifyUser(
    input: CreateNotificationInput,
    prefKey?: NotificationPrefKey
  ): Promise<{ created: boolean; notification?: NotificationPushEvent }> {
    try {
      if (prefKey) {
        const recipients = await NotificationRepo.getHouseholdRecipients(input.householdId);
        const target = recipients.find((r) => r.userId === input.userId);
        if (target && !isPreferenceEnabled(target.user?.preferences, prefKey)) {
          return { created: false };
        }
      }

      const row = await NotificationRepo.createOne(input);
      const event = toPushEvent(row);
      notificationBroker.publish(event);
      return { created: true, notification: event };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return { created: false };
      }
      logger.warn(
        { err: error, userId: input.userId, type: input.type },
        'Failed to create notification'
      );
      return { created: false };
    }
  }

  /**
   * Atomically enforces the once-per-day nudge rule via Postgres unique dedupeKey.
   * Returns lastNudgedAt & nextAllowedAt ISO timestamps so the client computes countdown locally.
   */
  static async createNudgeWithDailyLimit(
    input: CreateNotificationInput & { dedupeKey: string }
  ): Promise<NudgeCooldownResult> {
    const existing = await NotificationRepo.findByDedupeKey(input.dedupeKey);
    if (existing) {
      return buildCooldownResponse(existing.createdAt);
    }

    try {
      const created = await NotificationRepo.createOne(input);
      notificationBroker.publish(toPushEvent(created));
      return {
        allowed: true,
        lastNudgedAt: created.createdAt.toISOString(),
        nextAllowedAt: new Date(created.createdAt.getTime() + NUDGE_COOLDOWN_MS).toISOString(),
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const winner = await NotificationRepo.findByDedupeKey(input.dedupeKey);
        if (winner) return buildCooldownResponse(winner.createdAt);
        return buildCooldownResponse(new Date());
      }
      throw error;
    }
  }

  static async sendPaymentNudge(params: {
    householdId: string;
    actorId: string;
    recipientId: string;
    amount?: number;
    actorName?: string;
  }) {
    if (params.actorId === params.recipientId) {
      return ApiResponse.error(
        'Cannot send a payment reminder to yourself',
        StatusCodes.BAD_REQUEST
      );
    }

    const auth = await authorizeHouseholdMember(params.actorId, params.householdId);
    if (!auth.authorized) return auth.error;

    const recipientAuth = await authorizeHouseholdMember(params.recipientId, params.householdId);
    if (!recipientAuth.authorized) return recipientAuth.error;

    const dedupeKey = buildPaymentNudgeKey(params.householdId, params.recipientId, params.actorId);
    const formattedAmount =
      typeof params.amount === 'number' && Number.isFinite(params.amount) && params.amount > 0
        ? ` (${params.amount.toFixed(2)})`
        : '';

    const cooldown = await NotificationService.createNudgeWithDailyLimit({
      userId: params.recipientId,
      householdId: params.householdId,
      actorId: params.actorId,
      type: NotificationType.PAYMENT_NUDGE,
      title: 'Payment reminder',
      body: `${params.actorName || 'A flatmate'} nudged you about a pending balance${formattedAmount}.`,
      metadata: {
        amount: params.amount ?? null,
        route: '/expenses',
      },
      dedupeKey,
    });

    if (!cooldown.allowed) {
      return ApiResponse.error(
        'You can nudge this flatmate once per day for a payment reminder.',
        StatusCodes.TOO_MANY_REQUESTS,
        cooldown
      );
    }

    return ApiResponse.success(
      {
        recipientId: params.recipientId,
        lastNudgedAt: cooldown.lastNudgedAt,
        nextAllowedAt: cooldown.nextAllowedAt,
      },
      'Payment reminder sent',
      StatusCodes.OK
    );
  }

  static async pruneOldRead(days: number = NOTIFICATION_RETENTION_DAYS): Promise<number> {
    const cutoff = new Date(Date.now() - days * NUDGE_COOLDOWN_MS);
    const result = await NotificationRepo.pruneOldRead(cutoff);
    return result.count;
  }

  static async deleteForUser(notificationId: string, userId: string) {
    const existing = await NotificationRepo.findByIdForUser(notificationId, userId);
    if (!existing) {
      return ApiResponse.error('Notification not found', StatusCodes.NOT_FOUND);
    }

    if (isStickyNotificationType(existing.type)) {
      return ApiResponse.error(
        'Nudge reminders stay pinned until the task is completed or settled.',
        StatusCodes.BAD_REQUEST
      );
    }

    await NotificationRepo.deleteByIdForUser(notificationId, userId);
    const unreadCount = await NotificationRepo.unreadCount(userId);
    return ApiResponse.success({ notificationId, unreadCount }, 'Notification deleted');
  }

  static async dissolveChoreNotifications(householdId: string, choreId: string): Promise<number> {
    try {
      const result = await NotificationRepo.deleteChoreNotifications(householdId, choreId);
      return result.count;
    } catch (error) {
      logger.warn({ err: error, householdId, choreId }, 'Failed to dissolve chore notifications');
      return 0;
    }
  }
}

function buildCooldownResponse(lastNudgedAt: Date): NudgeCooldownResult {
  const nextAllowedDate = new Date(lastNudgedAt.getTime() + NUDGE_COOLDOWN_MS);
  const retryAfterSeconds = Math.max(0, Math.ceil((nextAllowedDate.getTime() - Date.now()) / 1000));
  return {
    allowed: false,
    lastNudgedAt: lastNudgedAt.toISOString(),
    nextAllowedAt: nextAllowedDate.toISOString(),
    retryAfterSeconds,
  };
}
