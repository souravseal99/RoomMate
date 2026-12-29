import { describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import type { Request, Response } from 'express';
import dashboardRouter from '@src/dashboard/dashboard.routes';
import ensureAuthenticated from '@src/auth/middlewares/ensureAuthenticated';
import { DashboardController } from '@src/dashboard/dashboard.controller';

vi.mock('@src/dashboard/dashboard.controller', () => ({
  DashboardController: {
    stats: vi.fn(),
  },
}));

describe('Dashboard Routes', () => {
  it('mounts ensureAuthenticated middleware on GET / (B3)', () => {
    const rootRoute = dashboardRouter.stack.find(
      (layer) => layer.route?.path === '/' && layer.route.methods.get
    );

    expect(rootRoute).toBeDefined();
    const handlers = rootRoute?.route?.stack.map((s) => s.handle) ?? [];
    expect(handlers).toContain(ensureAuthenticated);
  });

  it('rejects unauthenticated requests with 401 without calling controller (B3)', async () => {
    const req = { headers: {} } as unknown as Request;
    const jsonMock = vi.fn();
    const statusMock = vi.fn().mockReturnValue({ json: jsonMock });
    const res = { status: statusMock, json: jsonMock } as unknown as Response;
    const nextMock = vi.fn();

    ensureAuthenticated(req, res, nextMock);

    expect(statusMock).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(nextMock).not.toHaveBeenCalled();
    expect(DashboardController.stats).not.toHaveBeenCalled();
  });
});
