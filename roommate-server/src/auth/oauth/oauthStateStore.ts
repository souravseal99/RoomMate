import { getRedisClient } from '@common/utils/redis';
import { OAuthHandoffPayload, OAuthStatePayload } from './oauth.types';

const STATE_PREFIX = 'oauth:state:';
const HANDOFF_PREFIX = 'oauth:handoff:';

export const OAUTH_STATE_TTL_SECONDS = 600; // 10 minutes
export const OAUTH_HANDOFF_TTL_SECONDS = 60; // 60 seconds

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

// Fallback for local development or unit tests when Redis is unavailable.
const memoryStore = new Map<string, MemoryEntry>();

function sweepExpired(now: number) {
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAt <= now) {
      memoryStore.delete(key);
    }
  }
}

async function setEx(key: string, value: string, ttlSeconds: number): Promise<void> {
  const redis = getRedisClient();
  if (redis && redis.status === 'ready') {
    await redis.set(key, value, 'EX', ttlSeconds);
    return;
  }

  const now = Date.now();
  sweepExpired(now);
  memoryStore.set(key, {
    value,
    expiresAt: now + ttlSeconds * 1000,
  });
}

async function getDel(key: string): Promise<string | null> {
  const redis = getRedisClient();
  if (redis && redis.status === 'ready') {
    return await redis.getdel(key);
  }

  const now = Date.now();
  const entry = memoryStore.get(key);
  if (!entry) return null;

  // Delete immediately to guarantee single-use semantics.
  memoryStore.delete(key);
  if (entry.expiresAt <= now) {
    return null;
  }
  return entry.value;
}

export class OAuthStateStore {
  static async saveState(state: string, payload: OAuthStatePayload): Promise<void> {
    await setEx(`${STATE_PREFIX}${state}`, JSON.stringify(payload), OAUTH_STATE_TTL_SECONDS);
  }

  static async consumeState(state: string): Promise<OAuthStatePayload | null> {
    const raw = await getDel(`${STATE_PREFIX}${state}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as OAuthStatePayload;
    } catch {
      return null;
    }
  }

  static async saveHandoff(code: string, payload: OAuthHandoffPayload): Promise<void> {
    await setEx(`${HANDOFF_PREFIX}${code}`, JSON.stringify(payload), OAUTH_HANDOFF_TTL_SECONDS);
  }

  static async consumeHandoff(code: string): Promise<OAuthHandoffPayload | null> {
    const raw = await getDel(`${HANDOFF_PREFIX}${code}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as OAuthHandoffPayload;
    } catch {
      return null;
    }
  }

  /** Exposed for unit tests only. */
  static _clearMemoryStore(): void {
    memoryStore.clear();
  }
}
