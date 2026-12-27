import { calculateChoreKarma, getStartAndEndOfWeek, WeekDayMetric } from '@src/chore/utils';

export interface PunchcardChoreInput {
  choreId: string;
  description: string;
  priority: string | null;
  frequency: string;
  completed: boolean;
  completedAt?: Date | string | null;
  nextDue: Date | string;
  assignedTo?: { name: string } | null;
}

export type EnrichedChore<T extends PunchcardChoreInput> = T & {
  assignedToName: string;
  karma: number;
};

function enrichChore<T extends PunchcardChoreInput>(chore: T | null): EnrichedChore<T> | null {
  if (!chore) return null;
  return {
    ...chore,
    assignedToName: chore.assignedTo?.name || 'Flatmate',
    karma: calculateChoreKarma(chore.priority, chore.frequency),
  };
}

function getDayBounds(date: Date): { start: Date; end: Date } {
  return {
    start: new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0),
    end: new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999),
  };
}

function matchesDayWindow(chore: PunchcardChoreInput, start: Date, end: Date): boolean {
  const due = new Date(chore.nextDue);
  const completedDate = chore.completedAt ? new Date(chore.completedAt) : null;
  return (
    (due >= start && due <= end) ||
    Boolean(completedDate && completedDate >= start && completedDate <= end)
  );
}

function resolveDayStatus(
  isToday: boolean,
  isPast: boolean,
  completedCount: number,
  totalCount: number
): WeekDayMetric['status'] {
  if (totalCount === 0) return 'rest';
  if (isToday) return completedCount === totalCount ? 'today-done' : 'pending';
  if (isPast) return completedCount === totalCount ? 'completed' : 'missed';
  return 'upcoming';
}

export function computePunchcardMetrics<T extends PunchcardChoreInput>(
  chores: T[],
  now: Date = new Date()
) {
  const { start: todayStart, end: todayEnd } = getDayBounds(now);

  // Incomplete chores sorted by HIGH priority first, then earliest due date.
  const incompleteChores = chores
    .filter((c) => !c.completed)
    .sort((a, b) => {
      if (a.priority === 'HIGH' && b.priority !== 'HIGH') return -1;
      if (b.priority === 'HIGH' && a.priority !== 'HIGH') return 1;
      return new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime();
    });

  // Include rolled-over chores with a preserved `completedAt` timestamp.
  const completedChores = chores
    .filter((c) => c.completed || Boolean(c.completedAt))
    .sort((a, b) => {
      const timeB = new Date(b.completedAt || b.nextDue).getTime();
      const timeA = new Date(a.completedAt || a.nextDue).getTime();
      return timeB - timeA;
    });

  const activeChore = enrichChore(incompleteChores[0] || null);
  const nextChore = enrichChore(incompleteChores[1] || null);
  const recentCompletedChore = enrichChore(completedChores[0] || null);

  let currentStreakDays = 0;
  const todayCompleted = completedChores.some((c) => {
    const timestamp = c.completedAt ? new Date(c.completedAt) : new Date(c.nextDue);
    return timestamp >= todayStart && timestamp <= todayEnd;
  });
  if (todayCompleted) currentStreakDays += 1;

  for (let offset = 1; offset <= 30; offset++) {
    const dayDate = new Date(todayStart);
    dayDate.setDate(todayStart.getDate() - offset);
    const { start: dayStart, end: dayEnd } = getDayBounds(dayDate);

    const dayChores = chores.filter((c) => matchesDayWindow(c, dayStart, dayEnd));
    if (dayChores.length === 0) continue; // Rest day keeps streak alive

    const hasOverdueUnfinished = dayChores.some(
      (c) => !c.completed && new Date(c.nextDue) < dayEnd
    );
    const hasCompleted = dayChores.some((c) => c.completed);

    if (hasCompleted && !hasOverdueUnfinished) {
      currentStreakDays += 1;
    } else if (hasOverdueUnfinished) {
      break;
    }
  }

  const streakDays = Math.max(currentStreakDays, completedChores.length > 0 ? 1 : 0);
  const streakLabel = streakDays > 0 ? `${streakDays}-Day Streak` : 'House Streak';

  const { monday } = getStartAndEndOfWeek(now);
  const weekDays: WeekDayMetric[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((dayLetter, idx) => {
    const dayDate = new Date(monday);
    dayDate.setDate(monday.getDate() + idx);
    const { start: dayStart, end: dayEnd } = getDayBounds(dayDate);

    const isToday = dayStart.getTime() <= now.getTime() && now.getTime() <= dayEnd.getTime();
    const isPast = dayEnd.getTime() < now.getTime();
    const dayChores = chores.filter((c) => matchesDayWindow(c, dayStart, dayEnd));
    const completedCount = dayChores.filter((c) => c.completed).length;
    const totalCount = dayChores.length;

    return {
      day: dayLetter,
      date: dayStart.toISOString().split('T')[0],
      isToday,
      status: resolveDayStatus(isToday, isPast, completedCount, totalCount),
      completedCount,
      totalCount,
    };
  });

  const thisWeekChores = weekDays.reduce((acc, d) => acc + d.totalCount, 0);
  const thisWeekCompleted = weekDays.reduce((acc, d) => acc + d.completedCount, 0);
  const totalCount = thisWeekChores > 0 ? thisWeekChores : chores.length > 0 ? chores.length : 1;
  const completedCount = thisWeekChores > 0 ? thisWeekCompleted : completedChores.length;
  const rhythmPercent = Math.min(Math.round((completedCount / totalCount) * 100), 100);

  return {
    streak: { streakDays, streakLabel },
    rhythm: { totalCount, completedCount, rhythmPercent, weekDays },
    activeChore,
    nextChore,
    recentCompletedChore,
    nextRotationNote: nextChore
      ? {
          assigneeName: nextChore.assignedToName || 'Flatmate',
          description: nextChore.description,
          nextDue: nextChore.nextDue,
        }
      : null,
  };
}
