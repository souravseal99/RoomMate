export type NotificationType =
  | 'EXPENSE_ADDED'
  | 'CHORE_ASSIGNED'
  | 'CHORE_COMPLETED'
  | 'CHORE_DUE_REMINDER'
  | 'CHORE_NUDGE'
  | 'PAYMENT_NUDGE'
  | 'SETTLEMENT_RECORDED'
  | 'INVENTORY_LOW'
  | 'HOUSEHOLD_JOINED';

export interface NotificationItem {
  notificationId: string;
  userId: string;
  householdId: string;
  actorId: string | null;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: {
    route?: string;
    choreId?: string;
    expenseId?: string;
    settlementId?: string;
    amount?: number | null;
    [key: string]: unknown;
  };
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsListResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export interface NudgeCooldownPayload {
  lastNudgedAt?: string;
  nextAllowedAt?: string;
  retryAfterSeconds?: number;
}
