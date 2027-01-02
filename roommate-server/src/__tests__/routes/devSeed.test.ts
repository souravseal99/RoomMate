import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as childProcess from 'child_process';

vi.mock('child_process', () => ({
  exec: vi.fn(),
}));

// Stub unrelated heavy routers and docs deps so this test only loads /dev/seed logic.
const { emptyRouterFactory } = vi.hoisted(() => ({
  emptyRouterFactory: async () => {
    const { Router } = await import('express');
    return { default: Router() };
  },
}));

vi.mock('@src/users/user.routes', emptyRouterFactory);
vi.mock('@src/auth/auth.routes', emptyRouterFactory);
vi.mock('@src/households/household.routes', emptyRouterFactory);
vi.mock('@src/expenses/expense.routes', emptyRouterFactory);
vi.mock('@src/chore/chore.routes', emptyRouterFactory);
vi.mock('@src/inventory/inventory.routes', emptyRouterFactory);
vi.mock('@src/shopping-cart/shoppingCart.routes', emptyRouterFactory);
vi.mock('@src/household-members/householdMember.routes', emptyRouterFactory);
vi.mock('@src/dashboard/dashboard.routes', emptyRouterFactory);
vi.mock('@src/events/householdEvent.routes', emptyRouterFactory);
vi.mock('@src/notifications/notification.routes', emptyRouterFactory);
vi.mock('@src/payments/payment.routes', emptyRouterFactory);
vi.mock('@common/utils/prisma', () => ({ default: { $queryRaw: vi.fn() } }));
vi.mock('yaml', () => ({ parse: vi.fn(() => ({})) }));
vi.mock('@scalar/express-api-reference', () => ({
  apiReference: vi.fn(() => (_req: unknown, _res: unknown, next: () => void) => next()),
}));

interface RouteLayer {
  route?: {
    path: string;
    stack: Array<{
      handle: (req: Request, res: Response, ...args: unknown[]) => unknown;
    }>;
  };
}

type ExecCallback = (error: Error | null, stdout: string, stderr: string) => void;

describe('POST /dev/seed Security & Path Protection (VULN-15)', () => {
  const originalEnv = { ...process.env };
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let statusCode = 200;
  let responseData: Record<string, unknown> | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    process.env = { ...originalEnv };
    statusCode = 200;
    responseData = null;

    mockResponse = {
      status: vi.fn().mockImplementation((code: number) => {
        statusCode = code;
        return mockResponse;
      }),
      json: vi.fn().mockImplementation((data: Record<string, unknown>) => {
        responseData = data;
        return mockResponse;
      }),
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('should NOT mount /dev/seed route when NODE_ENV is production', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ENABLE_DEV_SEED = 'true';

    const { default: routes } = await import('@src/routes');

    const devSeedRoute = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );

    expect(devSeedRoute).toBeUndefined();
  });

  it('should NOT mount /dev/seed route in development when ENABLE_DEV_SEED is false', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_DEV_SEED = 'false';

    const { default: routes } = await import('@src/routes');

    const devSeedRoute = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );

    expect(devSeedRoute).toBeUndefined();
  });

  it('should reject /dev/seed with 403 when x-dev-seed-secret header is missing', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_DEV_SEED = 'true';
    process.env.DEV_SEED_SECRET = 'super_secure_seed_token';

    const { default: routes } = await import('@src/routes');
    const devSeedLayer = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );
    expect(devSeedLayer).toBeDefined();

    const handler = devSeedLayer!.route!.stack[devSeedLayer!.route!.stack.length - 1].handle;
    mockRequest = {
      headers: {},
    };

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusCode).toBe(StatusCodes.FORBIDDEN);
    expect(responseData).toEqual({
      message: 'Forbidden: Invalid or missing dev seed secret',
    });
  });

  it('should reject /dev/seed with 403 when x-dev-seed-secret header is incorrect', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_DEV_SEED = 'true';
    process.env.DEV_SEED_SECRET = 'super_secure_seed_token';

    const { default: routes } = await import('@src/routes');
    const devSeedLayer = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );

    const handler = devSeedLayer!.route!.stack[devSeedLayer!.route!.stack.length - 1].handle;
    mockRequest = {
      headers: {
        'x-dev-seed-secret': 'wrong_token',
      },
    };

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusCode).toBe(StatusCodes.FORBIDDEN);
    expect(responseData).toEqual({
      message: 'Forbidden: Invalid or missing dev seed secret',
    });
  });

  it('should execute idempotent seeder and return sanitized message when authorized', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_DEV_SEED = 'true';
    process.env.DEV_SEED_SECRET = 'super_secure_seed_token';

    vi.mocked(childProcess.exec).mockImplementation((_cmd, callback) => {
      const cb = callback as unknown as ExecCallback;
      cb(null, 'Sensitive stdout path /var/internal/db', '');
      return {} as unknown as childProcess.ChildProcess;
    });

    const { default: routes } = await import('@src/routes');
    const devSeedLayer = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );

    const handler = devSeedLayer!.route!.stack[devSeedLayer!.route!.stack.length - 1].handle;
    mockRequest = {
      headers: {
        'x-dev-seed-secret': 'super_secure_seed_token',
      },
    };

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusCode).toBe(StatusCodes.OK);
    // Verifies idempotent seeder is called instead of destructive seeder
    expect(childProcess.exec).toHaveBeenCalledWith(
      'npm run db:seed:idempotent',
      expect.any(Function)
    );
    expect(responseData).toEqual({
      message: 'Database seeded successfully for development',
    });
    // Ensure sensitive stdout is NOT exposed to client
    expect(responseData?.output).toBeUndefined();
  });

  it('should return sanitized 500 when seeding fails without leaking stderr or error message', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_DEV_SEED = 'true';
    process.env.DEV_SEED_SECRET = 'super_secure_seed_token';

    vi.mocked(childProcess.exec).mockImplementation((_cmd, callback) => {
      const cb = callback as unknown as ExecCallback;
      cb(new Error('Internal Prisma DB connection failure'), '', 'Sensitive stderr trace');
      return {} as unknown as childProcess.ChildProcess;
    });

    const { default: routes } = await import('@src/routes');
    const devSeedLayer = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );

    const handler = devSeedLayer!.route!.stack[devSeedLayer!.route!.stack.length - 1].handle;
    mockRequest = {
      headers: {
        'x-dev-seed-secret': 'super_secure_seed_token',
      },
    };

    await handler(mockRequest as Request, mockResponse as Response);

    expect(statusCode).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(responseData).toEqual({
      message: 'Seeding failed',
    });
    expect(responseData?.error).toBeUndefined();
    expect(responseData?.stderr).toBeUndefined();
  });

  it('should have rate limiting middleware attached to /dev/seed route', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_DEV_SEED = 'true';

    const { default: routes } = await import('@src/routes');
    const devSeedLayer = (routes.stack as RouteLayer[]).find(
      (layer: RouteLayer) => layer.route && layer.route.path === '/dev/seed'
    );

    expect(devSeedLayer).toBeDefined();
    expect(devSeedLayer!.route!.stack.length).toBeGreaterThan(1);
  });
});
