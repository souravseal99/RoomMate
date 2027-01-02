/**
 * Pure client-side countdown formatter for the once-per-day nudge rule.
 * Computes remaining duration directly from the server's DB timestamp (nextAllowedAt / lastNudgedAt).
 */
export const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function getRemainingNudgeMs(
  nextAllowedAt?: string | null,
  lastNudgedAt?: string | null
): number {
  const targetMs = nextAllowedAt
    ? new Date(nextAllowedAt).getTime()
    : lastNudgedAt
      ? new Date(lastNudgedAt).getTime() + NUDGE_COOLDOWN_MS
      : 0;

  if (!Number.isFinite(targetMs) || targetMs <= 0) return 0;
  return Math.max(0, targetMs - Date.now());
}

export function formatRemainingTime(remainingMs: number): string {
  if (remainingMs <= 0) return 'now';
  const totalMinutes = Math.ceil(remainingMs / 60_000);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

export function buildNudgeCooldownToastMessage(
  targetName: string,
  nextAllowedAt?: string | null,
  lastNudgedAt?: string | null
): string {
  const remainingMs = getRemainingNudgeMs(nextAllowedAt, lastNudgedAt);
  if (remainingMs <= 0) {
    return `You can nudge ${targetName} once per day.`;
  }
  return `You can nudge ${targetName} once per day. Try again in ${formatRemainingTime(remainingMs)}.`;
}
