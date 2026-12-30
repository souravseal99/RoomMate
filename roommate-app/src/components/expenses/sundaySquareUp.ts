import type { OptimizedSettlement } from '@/types/expenseTypes';

/** The reminder runs on the device's local Sunday, from noon to midnight. */
export function isSundaySquareUpTime(now: Date): boolean {
  return now.getDay() === 0 && now.getHours() >= 12;
}

export function localDateKey(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function pendingSquareUpCount(
  settlements: readonly Pick<OptimizedSettlement, 'amount'>[] | undefined
): number {
  return settlements?.filter(({ amount }) => Number.isFinite(amount) && amount > 0).length ?? 0;
}

export function squareUpMuteKey(userId: string, householdId: string): string {
  // One stored date per user and household; the next Sunday is not muted.
  return `roommate:sunday-square-up:${JSON.stringify([userId, householdId])}`;
}

export function createSquareUpMuteStore(getStorage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  const memory = new Map<string, string>();

  return {
    isMuted(key: string, date: string): boolean {
      try {
        return getStorage().getItem(key) === date || memory.get(key) === date;
      } catch {
        return memory.get(key) === date;
      }
    },
    mute(key: string, date: string): void {
      memory.set(key, date);
      try {
        getStorage().setItem(key, date);
      } catch {
        // Private browsing, disabled storage or storage quota: stay muted
        // for this date in the current app session.
      }
    },
  };
}
