import {
  FREQUENCY_DAILY,
  FREQUENCY_TWICE_WEEKLY,
  FREQUENCY_WEEKLY,
  FREQUENCY_BI_WEEKLY,
  FREQUENCY_MONTHLY,
} from "@src/chore/config";

export const RECURRING_FREQUENCIES = new Set<string>([
  FREQUENCY_DAILY,
  FREQUENCY_TWICE_WEEKLY,
  FREQUENCY_WEEKLY,
  FREQUENCY_BI_WEEKLY,
  FREQUENCY_MONTHLY,
]);

export function normalizeFrequency(frequency?: string | null): string {
  return (frequency || "").trim().toLowerCase();
}

export function isRecurringFrequency(frequency?: string | null): boolean {
  return RECURRING_FREQUENCIES.has(normalizeFrequency(frequency));
}

function addMonthsClamped(date: Date, months: number): Date {
  const result = new Date(date);
  const originalDay = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const daysInTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(originalDay, daysInTargetMonth));
  return result;
}

/**
 * Advances a single recurrence cycle with case-insensitive frequency matching
 * and month-end clamping (e.g. Jan 31 + 1 month -> Feb 28 / Feb 29).
 */
export function stepDueDate(currentDueDate: Date, frequency: string): Date {
  const normalized = normalizeFrequency(frequency);
  const next = new Date(currentDueDate);

  switch (normalized) {
    case FREQUENCY_DAILY:
      next.setDate(next.getDate() + 1);
      return next;
    case FREQUENCY_TWICE_WEEKLY:
      next.setDate(next.getDate() + 3);
      return next;
    case FREQUENCY_WEEKLY:
      next.setDate(next.getDate() + 7);
      return next;
    case FREQUENCY_BI_WEEKLY:
      next.setDate(next.getDate() + 14);
      return next;
    case FREQUENCY_MONTHLY:
      return addMonthsClamped(next, 1);
    default:
      return next;
  }
}

/**
 * Advances a recurring chore's due date by at least one cycle, catching up
 * if the chore was overdue so the next due date always lands strictly after `now`.
 */
export function advanceDueDate(
  currentDueDate: Date,
  frequency: string,
  now?: Date,
): Date {
  if (!isRecurringFrequency(frequency)) {
    return new Date(currentDueDate);
  }

  let next = stepDueDate(currentDueDate, frequency);
  if (!now) return next;

  // Guard against degenerate loops while still advancing arbitrarily overdue chores
  let steps = 1;
  while (next.getTime() <= now.getTime() && steps < 500) {
    next = stepDueDate(next, frequency);
    steps += 1;
  }

  return next;
}

/**
 * Optional deterministic round-robin assignee helper for rotating recurring duties.
 */
export function resolveNextAssignee(
  currentAssigneeId: string | null,
  members: Array<{ userId: string }>,
): string | null {
  if (members.length === 0) return currentAssigneeId;
  if (members.length === 1) return members[0].userId;

  const sortedIds = members.map((m) => m.userId).sort();
  if (!currentAssigneeId) return sortedIds[0];

  const currentIndex = sortedIds.indexOf(currentAssigneeId);
  if (currentIndex === -1) return sortedIds[0];
  return sortedIds[(currentIndex + 1) % sortedIds.length];
}

export type CompletionTransition =
  | {
      kind: "rollover";
      completed: false;
      completedAt: Date;
      nextDue: Date;
      previousDue: Date;
      rolledOver: true;
    }
  | {
      kind: "complete-once";
      completed: true;
      completedAt: Date;
      rolledOver: false;
    }
  | {
      kind: "reopen";
      completed: false;
      completedAt: null;
      rolledOver: false;
    };

export function computeCompletionTransition(
  chore: { frequency: string; nextDue: Date },
  completed: boolean,
  now: Date = new Date(),
): CompletionTransition {
  if (!completed) {
    return {
      kind: "reopen",
      completed: false,
      completedAt: null,
      rolledOver: false,
    };
  }

  if (isRecurringFrequency(chore.frequency)) {
    return {
      kind: "rollover",
      completed: false,
      completedAt: now,
      nextDue: advanceDueDate(chore.nextDue, chore.frequency, now),
      previousDue: new Date(chore.nextDue),
      rolledOver: true,
    };
  }

  return {
    kind: "complete-once",
    completed: true,
    completedAt: now,
    rolledOver: false,
  };
}
