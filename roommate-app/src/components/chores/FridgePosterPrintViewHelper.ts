import type { ChoreItem } from '@/types/choreTypes';

export function getWeeklyRota(chores: ChoreItem[], householdId: ChoreItem['householdId']) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const last = new Date(end);
  last.setDate(end.getDate() - 1);
  const rota = chores
    .filter((chore) => {
      const due = new Date(chore.nextDue);
      return chore.householdId === householdId && due >= start && due < end;
    })
    .sort((a, b) => new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime());

  return { start, last, rota };
}

export function formatPosterDate(date: Date) {
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
