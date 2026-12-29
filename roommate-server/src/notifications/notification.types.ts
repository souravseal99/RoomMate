import type { NotificationType, Prisma } from '@generated/prisma/client';

export const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_NOTIFICATION_LIMIT = 20;
export const MAX_NOTIFICATION_LIMIT = 50;
export const NOTIFICATION_RETENTION_DAYS = 30;
export const MAX_SSE_CLIENTS = 100;
export const SSE_HEARTBEAT_MS = 25_000;

export type NotificationPrefKey =
  'choreAssigned' | 'choreDue' | 'expenseAdded' | 'settlementConfirmed' | 'lowInventory';

export interface NotificationPushEvent {
  notificationId: string;
  userId: string;
  householdId: string;
  actorId: string | null;
  type: NotificationType;
  title: string;
  body: string;
  metadata: Prisma.JsonValue;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationBroker {
  publish(event: NotificationPushEvent): void;
  subscribe(userId: string, handler: (event: NotificationPushEvent) => void): () => void;
  getActiveClientCount(): number;
  close(): Promise<void>;
}

export interface CreateNotificationInput {
  userId: string;
  householdId: string;
  actorId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: Prisma.InputJsonValue;
  dedupeKey?: string | null;
}

export function getUtcDayBucket(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function buildChoreNudgeKey(
  choreId: string,
  actorId: string,
  date: Date = new Date()
): string {
  return `nudge:chore:${choreId}:${actorId}:${getUtcDayBucket(date)}`;
}

export function buildPaymentNudgeKey(
  householdId: string,
  recipientId: string,
  actorId: string,
  date: Date = new Date()
): string {
  return `nudge:payment:${householdId}:${recipientId}:${actorId}:${getUtcDayBucket(date)}`;
}

export function buildChoreReminderKey(choreId: string, dueDate: Date): string {
  return `reminder:chore:${choreId}:${getUtcDayBucket(dueDate)}`;
}
