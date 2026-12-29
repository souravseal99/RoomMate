import prisma from '@common/utils/prisma';
import { NotificationType } from '@generated/prisma/client';
import { createModuleLogger } from '@common/utils/logger';
import { NotificationService } from '@src/notifications/notification.service';
import {
  buildChoreReminderKey,
  NOTIFICATION_RETENTION_DAYS,
  NUDGE_COOLDOWN_MS,
} from '@src/notifications/notification.types';

const logger = createModuleLogger('chore-reminder-job');
const HOURLY_INTERVAL_MS = 60 * 60 * 1000;

let jobTimer: NodeJS.Timeout | null = null;
let lastPruneDay = '';

export async function runChoreReminderBatch(now: Date = new Date()): Promise<number> {
  const in24Hours = new Date(now.getTime() + NUDGE_COOLDOWN_MS);

  const upcomingChores = await prisma.chore.findMany({
    where: {
      completed: false,
      assignedToId: { not: null },
      nextDue: {
        gte: now,
        lte: in24Hours,
      },
    },
    select: {
      choreId: true,
      description: true,
      householdId: true,
      assignedToId: true,
      nextDue: true,
    },
  });

  let createdCount = 0;
  for (const chore of upcomingChores) {
    if (!chore.assignedToId) continue;

    const result = await NotificationService.notifyUser(
      {
        userId: chore.assignedToId,
        householdId: chore.householdId,
        actorId: null,
        type: NotificationType.CHORE_DUE_REMINDER,
        title: 'Duty due soon',
        body: `"${chore.description}" is due within 24 hours.`,
        metadata: {
          choreId: chore.choreId,
          nextDue: chore.nextDue.toISOString(),
          route: '/chores',
        },
        dedupeKey: buildChoreReminderKey(chore.choreId, chore.nextDue),
      },
      'choreDue'
    );

    if (result.created) createdCount += 1;
  }

  // Run read-notification retention cleanup once per UTC day
  const today = now.toISOString().slice(0, 10);
  if (lastPruneDay !== today) {
    lastPruneDay = today;
    const pruned = await NotificationService.pruneOldRead(NOTIFICATION_RETENTION_DAYS);
    if (pruned > 0) {
      logger.info(
        { pruned, retentionDays: NOTIFICATION_RETENTION_DAYS },
        'Pruned old read notifications'
      );
    }
  }

  return createdCount;
}

export function startChoreReminderJob(): void {
  if (jobTimer || process.env.NODE_ENV === 'test') return;

  jobTimer = setInterval(() => {
    void runChoreReminderBatch().catch((err) => {
      logger.warn({ err }, 'Hourly chore reminder batch failed');
    });
  }, HOURLY_INTERVAL_MS);
  jobTimer.unref();

  logger.info('Hourly chore reminder job started');
}

export function stopChoreReminderJob(): void {
  if (jobTimer) {
    clearInterval(jobTimer);
    jobTimer = null;
    logger.info('Hourly chore reminder job stopped');
  }
}
