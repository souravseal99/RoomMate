import prisma from '@common/utils/prisma';
import type { Prisma } from '@generated/prisma/client';
import type { CreateNotificationInput } from '@src/notifications/notification.types';

export class NotificationRepo {
  static async createOne(input: CreateNotificationInput) {
    return prisma.notification.create({
      data: {
        userId: input.userId,
        householdId: input.householdId,
        actorId: input.actorId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
        metadata: input.metadata ?? {},
        dedupeKey: input.dedupeKey ?? null,
      },
    });
  }

  static async createMany(inputs: CreateNotificationInput[]) {
    if (inputs.length === 0) return { count: 0 };
    return prisma.notification.createMany({
      data: inputs.map((input) => ({
        userId: input.userId,
        householdId: input.householdId,
        actorId: input.actorId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        dedupeKey: input.dedupeKey ?? null,
      })),
      skipDuplicates: true,
    });
  }

  static async findByDedupeKey(dedupeKey: string) {
    return prisma.notification.findUnique({
      where: { dedupeKey },
      select: {
        notificationId: true,
        createdAt: true,
      },
    });
  }

  static async listForUser(userId: string, limit: number) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  static async unreadCount(userId: string) {
    return prisma.notification.count({
      where: {
        userId,
        readAt: null,
      },
    });
  }

  static async markRead(notificationId: string, userId: string) {
    return prisma.notification.updateMany({
      where: {
        notificationId,
        userId,
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  }

  static async markAllRead(userId: string) {
    return prisma.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  }

  static async pruneOldRead(olderThan: Date) {
    return prisma.notification.deleteMany({
      where: {
        readAt: { not: null, lt: olderThan },
      },
    });
  }

  static async findByIdForUser(notificationId: string, userId: string) {
    return prisma.notification.findFirst({
      where: {
        notificationId,
        userId,
      },
      select: {
        notificationId: true,
        type: true,
      },
    });
  }

  static async deleteByIdForUser(notificationId: string, userId: string) {
    return prisma.notification.deleteMany({
      where: {
        notificationId,
        userId,
      },
    });
  }

  static async deleteChoreNotifications(householdId: string, choreId: string) {
    return prisma.notification.deleteMany({
      where: {
        householdId,
        type: {
          in: ['CHORE_ASSIGNED', 'CHORE_DUE_REMINDER', 'CHORE_NUDGE'],
        },
        metadata: {
          path: ['choreId'],
          equals: choreId,
        },
      },
    });
  }

  static async getHouseholdRecipients(householdId: string, excludeUserId?: string | null) {
    return prisma.householdMember.findMany({
      where: {
        householdId,
        ...(excludeUserId ? { userId: { not: excludeUserId } } : {}),
      },
      select: {
        userId: true,
        user: {
          select: {
            preferences: true,
          },
        },
      },
    });
  }
}
