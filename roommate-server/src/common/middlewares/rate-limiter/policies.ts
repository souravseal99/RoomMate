import * as crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import {
  ipKeyGenerator,
  rateLimit,
  type Options,
  type RateLimitRequestHandler,
} from 'express-rate-limit';
import { TokenBucketStore } from './tokenBucketStore';

const ONE_MINUTE_MS = 60 * 1000;
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

function extractIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || req.socket.remoteAddress || '127.0.0.1';
  return ipKeyGenerator(rawIp);
}

function standardLimitHandler(
  message: string
): (req: Request, res: Response, next: NextFunction, options: Options) => void {
  return (_req: Request, res: Response, _next: NextFunction, options: Options) => {
    res.status(options.statusCode).json({
      status: 'error',
      message,
      retryAfterSeconds: Math.ceil((options.windowMs || ONE_MINUTE_MS) / 1000),
    });
  };
}

interface PolicyConfig {
  windowMs: number;
  limit: number;
  prefix: string;
  message: string;
  skip?: (req: Request) => boolean;
  keyGenerator?: (req: Request) => string;
}

function createRateLimiterPolicy(config: PolicyConfig): RateLimitRequestHandler {
  return rateLimit({
    windowMs: config.windowMs,
    limit: config.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: config.skip,
    keyGenerator: config.keyGenerator ?? extractIp,
    store: new TokenBucketStore({
      capacity: config.limit,
      windowMs: config.windowMs,
      prefix: config.prefix,
    }),
    handler: standardLimitHandler(config.message),
  });
}

export const globalLimiter = createRateLimiterPolicy({
  windowMs: ONE_MINUTE_MS,
  limit: 120,
  prefix: 'rl:global:',
  skip: (req) => req.path === '/health' || req.path.startsWith('/health/') || req.path === '/ready',
  message: 'Too many requests from this IP, please try again in a minute.',
});

export const authAccountLimiter = createRateLimiterPolicy({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  prefix: 'rl:auth_acc:',
  keyGenerator: (req) => {
    const email = (req.body?.email || '').toLowerCase().trim();
    if (!email) return extractIp(req);
    return crypto.createHash('sha256').update(email).digest('hex');
  },
  message: 'Too many failed login attempts for this account. Please try again in 15 minutes.',
});

export const authIpLimiter = createRateLimiterPolicy({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 30,
  prefix: 'rl:auth_ip:',
  message: 'Too many login attempts from this network. Please try again in 15 minutes.',
});

export const authRegisterLimiter = createRateLimiterPolicy({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 5,
  prefix: 'rl:auth_reg:',
  message: 'Too many accounts created from this network. Please try again later.',
});

export const csrfTokenLimiter = createRateLimiterPolicy({
  windowMs: ONE_MINUTE_MS,
  limit: 20,
  prefix: 'rl:csrf:',
  message: 'Too many CSRF token requests. Please try again shortly.',
});

export const authRefreshLimiter = createRateLimiterPolicy({
  windowMs: ONE_MINUTE_MS,
  limit: 10,
  prefix: 'rl:refresh:',
  message: 'Too many token refresh requests. Please try again shortly.',
});

export const inviteLookupLimiter = createRateLimiterPolicy({
  windowMs: ONE_MINUTE_MS,
  limit: 10,
  prefix: 'rl:invite:',
  message: 'Too many join attempts. Please try again shortly.',
});

export const authenticatedLimiter = createRateLimiterPolicy({
  windowMs: ONE_MINUTE_MS,
  limit: 300,
  prefix: 'rl:auth_user:',
  keyGenerator: (req) => {
    const user = (req as Request & { user?: { userId?: string } }).user;
    return user?.userId ? `usr:${user.userId}` : `ip:${extractIp(req)}`;
  },
  message: 'Account rate limit exceeded. Please slow down your requests.',
});

export const devSeedLimiter = createRateLimiterPolicy({
  windowMs: ONE_MINUTE_MS,
  limit: 2,
  prefix: 'rl:dev_seed:',
  message: 'Too many database seed requests. Please wait a minute before retrying.',
});
