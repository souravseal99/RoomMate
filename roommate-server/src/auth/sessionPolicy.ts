export interface SessionPolicy {
  readonly rememberMe: boolean;
  readonly idleTtlMs: number;
  readonly maxTtlMs: number;
  readonly cookieMaxAgeMs?: number;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const ROTATION_GRACE_PERIOD_MS = 30 * 1000;

export const SESSION_POLICIES: Record<
  "persistent" | "ephemeral",
  SessionPolicy
> = Object.freeze({
  persistent: Object.freeze({
    rememberMe: true,
    idleTtlMs: 7 * DAY_MS,
    maxTtlMs: 30 * DAY_MS,
    cookieMaxAgeMs: 7 * DAY_MS,
  }),
  ephemeral: Object.freeze({
    rememberMe: false,
    idleTtlMs: 2 * HOUR_MS,
    maxTtlMs: 24 * HOUR_MS,
    cookieMaxAgeMs: undefined,
  }),
});

export function getSessionPolicy(rememberMe: boolean): SessionPolicy {
  return rememberMe ? SESSION_POLICIES.persistent : SESSION_POLICIES.ephemeral;
}

export function computeInitialSessionBounds(policy: SessionPolicy, now: Date) {
  const nowMs = now.getTime();
  return {
    expiresAt: new Date(nowMs + policy.idleTtlMs),
    maxExpiresAt: new Date(nowMs + policy.maxTtlMs),
  };
}

export function computeRenewedExpiry(
  policy: SessionPolicy,
  now: Date,
  maxExpiresAt: Date,
): Date {
  return new Date(
    Math.min(now.getTime() + policy.idleTtlMs, maxExpiresAt.getTime()),
  );
}
