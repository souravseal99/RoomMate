import { getRedisClient, isRedisReady } from '@common/utils/redis';

const localFailures = new Map<string, { count: number; lockedUntil: number }>();
const MAX_JOIN_FAILURES = 5;
const LOCKOUT_DURATION_SECONDS = 30 * 60;
const ROLLING_WINDOW_SECONDS = 15 * 60;

export async function checkJoinLockout(
  userId: string
): Promise<{ isLocked: boolean; remainingSeconds: number }> {
  const now = Math.floor(Date.now() / 1000);
  const lockKey = `rl:join_lock:${userId}`;

  const redis = getRedisClient();
  if (redis && isRedisReady()) {
    try {
      const ttl = await redis.ttl(lockKey);
      if (ttl > 0) {
        return { isLocked: true, remainingSeconds: ttl };
      }
    } catch {
      // Fall through to local check
    }
  }

  const record = localFailures.get(userId);
  if (record && record.lockedUntil > now) {
    return { isLocked: true, remainingSeconds: record.lockedUntil - now };
  }

  return { isLocked: false, remainingSeconds: 0 };
}

export async function recordJoinFailure(userId: string): Promise<{
  isLocked: boolean;
  remainingAttempts: number;
  lockoutSeconds: number;
}> {
  const now = Math.floor(Date.now() / 1000);
  const failKey = `rl:join_fail:${userId}`;
  const lockKey = `rl:join_lock:${userId}`;

  const redis = getRedisClient();
  if (redis && isRedisReady()) {
    try {
      const count = await redis.incr(failKey);
      if (count === 1) {
        await redis.expire(failKey, ROLLING_WINDOW_SECONDS);
      }

      if (count >= MAX_JOIN_FAILURES) {
        await redis.set(lockKey, '1', 'EX', LOCKOUT_DURATION_SECONDS);
        await redis.del(failKey);
        return { isLocked: true, remainingAttempts: 0, lockoutSeconds: LOCKOUT_DURATION_SECONDS };
      }

      return { isLocked: false, remainingAttempts: MAX_JOIN_FAILURES - count, lockoutSeconds: 0 };
    } catch {
      // Fall through to local record
    }
  }

  let record = localFailures.get(userId);
  if (!record || (record.lockedUntil > 0 && record.lockedUntil < now)) {
    record = { count: 1, lockedUntil: 0 };
  } else {
    record.count += 1;
  }

  if (record.count >= MAX_JOIN_FAILURES) {
    record.lockedUntil = now + LOCKOUT_DURATION_SECONDS;
    record.count = 0;
    localFailures.set(userId, record);
    return { isLocked: true, remainingAttempts: 0, lockoutSeconds: LOCKOUT_DURATION_SECONDS };
  }

  localFailures.set(userId, record);
  return {
    isLocked: false,
    remainingAttempts: MAX_JOIN_FAILURES - record.count,
    lockoutSeconds: 0,
  };
}

export async function resetJoinFailure(userId: string): Promise<void> {
  const failKey = `rl:join_fail:${userId}`;
  const lockKey = `rl:join_lock:${userId}`;

  localFailures.delete(userId);

  const redis = getRedisClient();
  if (redis && isRedisReady()) {
    try {
      await redis.del(failKey, lockKey);
    } catch {
      // Silent error handling on reset
    }
  }
}
