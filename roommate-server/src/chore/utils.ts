import {
  FREQUENCY_DAILY,
  FREQUENCY_TWICE_WEEKLY,
  FREQUENCY_WEEKLY,
  FREQUENCY_BI_WEEKLY,
  FREQUENCY_MONTHLY,
} from "@src/chore/config";

const RECURRING_FREQUENCIES = new Set<string>([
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

function shiftDueDate(
  currentDueDate: Date,
  frequency: string,
  direction: 1 | -1,
): Date {
  const shiftedDate = new Date(currentDueDate);

  switch (normalizeFrequency(frequency)) {
    case FREQUENCY_DAILY:
      shiftedDate.setDate(shiftedDate.getDate() + 1 * direction);
      break;
    case FREQUENCY_TWICE_WEEKLY:
      shiftedDate.setDate(shiftedDate.getDate() + 3 * direction);
      break;
    case FREQUENCY_WEEKLY:
      shiftedDate.setDate(shiftedDate.getDate() + 7 * direction);
      break;
    case FREQUENCY_BI_WEEKLY:
      shiftedDate.setDate(shiftedDate.getDate() + 14 * direction);
      break;
    case FREQUENCY_MONTHLY:
      shiftedDate.setMonth(shiftedDate.getMonth() + 1 * direction);
      break;
    default:
      break;
  }
  return shiftedDate;
}

export function getNextDueDate(currentDueDate: Date, frequency: string) {
  return shiftDueDate(currentDueDate, frequency, 1);
}

export function getPreviousDueDate(currentDueDate: Date, frequency: string) {
  return shiftDueDate(currentDueDate, frequency, -1);
}

export function getNextRotatedAssigneeId(
  currentAssignedToId: string | null | undefined,
  memberUserIds: string[],
): string | undefined {
  if (memberUserIds.length === 0) return undefined;
  const uniqueIds = Array.from(new Set(memberUserIds)).sort();
  if (!currentAssignedToId) return uniqueIds[0];
  const currentIdx = uniqueIds.indexOf(currentAssignedToId);
  if (currentIdx === -1) return uniqueIds[0];
  return uniqueIds[(currentIdx + 1) % uniqueIds.length];
}

export function calculateChoreKarma(
  priority?: string | null,
  frequency?: string | null,
): number {
  const basePoints: Record<string, number> = {
    HIGH: 25,
    MEDIUM: 15,
    LOW: 10,
  };

  const frequencyMultiplier: Record<string, number> = {
    daily: 1.0,
    "twice-weekly": 1.1,
    weekly: 1.2,
    "bi-weekly": 1.3,
    monthly: 1.5,
  };

  const base = basePoints[(priority || "MEDIUM").toUpperCase()] || 15;
  const mult =
    frequencyMultiplier[(frequency || "weekly").toLowerCase()] || 1.0;
  return Math.round(base * mult);
}

export interface WeekDayMetric {
  day: string;
  date: string;
  isToday: boolean;
  status:
    "completed" | "today-done" | "pending" | "missed" | "rest" | "upcoming";
  completedCount: number;
  totalCount: number;
}

export function getStartAndEndOfWeek(refDate: Date = new Date()) {
  const date = new Date(refDate);
  const day = (date.getDay() + 6) % 7; // Monday = 0, Sunday = 6

  const monday = new Date(date);
  monday.setDate(date.getDate() - day);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return { monday, sunday };
}
