import type { IncrementResponse, Options, Store } from 'express-rate-limit';
import { getRedisClient, isRedisReady } from '@common/utils/redis';
import { createModuleLogger } from '@common/utils/logger';
import { CircuitBreaker } from './circuitBreaker';

const logger = createModuleLogger('rateLimiter');
const sharedCircuitBreaker = new CircuitBreaker();

const TOKEN_BUCKET_LUA = `
local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refillRate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
local requested = tonumber(ARGV[4])
local ttl = tonumber(ARGV[5])

local data = redis.call('HMGET', key, 'tokens', 'lastUpdated')
local tokens = tonumber(data[1])
local lastUpdated = tonumber(data[2])

if tokens == nil or lastUpdated == nil then
  tokens = capacity
  lastUpdated = now
else
  local delta = math.max(0, now - lastUpdated)
  tokens = math.min(capacity, tokens + (delta * refillRate))
  lastUpdated = now
end

local allowed = 0
local remaining = tokens

if tokens >= requested then
  allowed = 1
  tokens = tokens - requested
  remaining = tokens
  redis.call('HMSET', key, 'tokens', tokens, 'lastUpdated', lastUpdated)
  redis.call('EXPIRE', key, ttl)
else
  allowed = 0
  remaining = tokens
end

local waitSeconds = 0
if refillRate > 0 then
  if allowed == 0 then
    waitSeconds = math.ceil((requested - tokens) / refillRate)
  else
    waitSeconds = math.ceil((capacity - tokens) / refillRate)
  end
end

return { allowed, math.floor(remaining), waitSeconds }
`;

interface LocalBucket {
  tokens: number;
  lastUpdated: number;
}

class LocalTokenBucket {
  private buckets = new Map<string, LocalBucket>();
  private readonly maxEntries = 10000;

  consume(
    key: string,
    capacity: number,
    refillRate: number,
    now: number
  ): { allowed: boolean; remaining: number; waitSeconds: number } {
    if (this.buckets.size > this.maxEntries) {
      const keys = Array.from(this.buckets.keys()).slice(0, Math.floor(this.maxEntries * 0.2));
      for (const k of keys) this.buckets.delete(k);
    }

    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { tokens: capacity, lastUpdated: now };
    } else {
      const delta = Math.max(0, now - bucket.lastUpdated);
      bucket.tokens = Math.min(capacity, bucket.tokens + delta * refillRate);
      bucket.lastUpdated = now;
    }

    let allowed = false;
    if (bucket.tokens >= 1) {
      allowed = true;
      bucket.tokens -= 1;
    }

    this.buckets.set(key, bucket);

    const waitSeconds =
      refillRate > 0
        ? allowed
          ? Math.ceil((capacity - bucket.tokens) / refillRate)
          : Math.ceil((1 - bucket.tokens) / refillRate)
        : 0;

    return { allowed, remaining: Math.floor(bucket.tokens), waitSeconds };
  }

  resetKey(key: string): void {
    this.buckets.delete(key);
  }

  resetAll(): void {
    this.buckets.clear();
  }
}

export interface TokenBucketOptions {
  capacity: number;
  windowMs: number;
  prefix?: string;
}

export class TokenBucketStore implements Store {
  capacity: number;
  refillRate: number;
  windowSeconds: number;
  prefix?: string;
  localKeys?: boolean;
  private circuitBreaker = sharedCircuitBreaker;
  private localStore = new LocalTokenBucket();

  constructor(options: TokenBucketOptions) {
    this.capacity = options.capacity;
    this.windowSeconds = Math.max(1, Math.floor(options.windowMs / 1000));
    this.refillRate = this.capacity / this.windowSeconds;
    this.prefix = options.prefix || 'rl:tb:';
  }

  init(_options: Options): void {
    // Required by express-rate-limit Store interface
  }

  async increment(key: string): Promise<IncrementResponse> {
    const fullKey = `${this.prefix}${key}`;
    const nowSeconds = Math.floor(Date.now() / 1000);
    const ttlSeconds = this.windowSeconds * 2;
    const redis = getRedisClient();

    if (redis && isRedisReady() && !this.circuitBreaker.isOpen()) {
      try {
        const result = (await redis.eval(
          TOKEN_BUCKET_LUA,
          1,
          fullKey,
          this.capacity,
          this.refillRate,
          nowSeconds,
          1,
          ttlSeconds
        )) as [number, number, number];

        this.circuitBreaker.recordSuccess();
        const [allowed, remaining, waitSeconds] = result;
        const totalHits = allowed === 1 ? this.capacity - remaining : this.capacity + 1;
        return { totalHits, resetTime: new Date(Date.now() + waitSeconds * 1000) };
      } catch (error) {
        this.circuitBreaker.recordFailure();
        if (process.env.NODE_ENV !== 'test') {
          logger.warn({ err: error }, 'Redis eval failed; falling back to local memory');
        }
      }
    }

    const { allowed, remaining, waitSeconds } = this.localStore.consume(
      fullKey,
      this.capacity,
      this.refillRate,
      nowSeconds
    );
    const totalHits = allowed ? this.capacity - remaining : this.capacity + 1;
    return { totalHits, resetTime: new Date(Date.now() + waitSeconds * 1000) };
  }

  async decrement(_key: string): Promise<void> {
    // Token bucket regenerates via time; decrement is a no-op
  }

  async resetKey(key: string): Promise<void> {
    const fullKey = `${this.prefix}${key}`;
    this.localStore.resetKey(fullKey);

    const redis = getRedisClient();
    if (redis && isRedisReady() && !this.circuitBreaker.isOpen()) {
      try {
        await redis.del(fullKey);
      } catch {
        // Silently ignore during reset
      }
    }
  }

  async resetAll(): Promise<void> {
    this.localStore.resetAll();
  }
}
