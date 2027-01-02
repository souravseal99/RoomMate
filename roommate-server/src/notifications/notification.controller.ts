import type { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { NotificationService } from '@src/notifications/notification.service';
import { notificationBroker } from '@src/notifications/notification.broker';
import {
  DEFAULT_NOTIFICATION_LIMIT,
  MAX_SSE_CLIENTS,
  SSE_HEARTBEAT_MS,
} from '@src/notifications/notification.types';

export class NotificationController {
  static async list(request: Request, response: Response) {
    const userId = request.user?.userId;
    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized' });
    }

    const limitParam = Number(request.query.limit ?? DEFAULT_NOTIFICATION_LIMIT);
    const { status, message, data } = await NotificationService.listForUser(userId, limitParam);
    return response.status(status).json({ message, data });
  }

  static async markRead(request: Request, response: Response) {
    const userId = request.user?.userId;
    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized' });
    }

    const notificationId = String(request.params.notificationId);
    const { status, message, data } = await NotificationService.markRead(notificationId, userId);
    return response.status(status).json({ message, data });
  }

  static async markAllRead(request: Request, response: Response) {
    const userId = request.user?.userId;
    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized' });
    }

    const { status, message, data } = await NotificationService.markAllRead(userId);
    return response.status(status).json({ message, data });
  }

  static async remove(request: Request, response: Response) {
    const userId = request.user?.userId;
    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized' });
    }

    const notificationId = String(request.params.notificationId);
    const { status, message, data } = await NotificationService.deleteForUser(
      notificationId,
      userId
    );
    return response.status(status).json({ message, data });
  }

  static async sendPaymentNudge(request: Request, response: Response) {
    const userId = request.user?.userId;
    if (!userId) {
      return response.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized' });
    }

    const { householdId, recipientId, amount } = request.body as {
      householdId?: string;
      recipientId?: string;
      amount?: number;
    };

    if (!householdId || !recipientId) {
      return response.status(StatusCodes.BAD_REQUEST).json({
        message: 'householdId and recipientId are required',
      });
    }

    const { status, message, data } = await NotificationService.sendPaymentNudge({
      householdId,
      actorId: userId,
      recipientId,
      amount: typeof amount === 'number' ? amount : undefined,
    });

    return response.status(status).json({ message, data });
  }

  static stream(request: Request, response: Response) {
    const userId = request.user?.userId;
    if (!userId) {
      response.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized' });
      return;
    }

    if (notificationBroker.getActiveClientCount() >= MAX_SSE_CLIENTS) {
      response.status(StatusCodes.SERVICE_UNAVAILABLE).json({
        message: 'Notification stream capacity reached; please retry shortly',
      });
      return;
    }

    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache, no-transform');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('X-Accel-Buffering', 'no');
    response.flushHeaders?.();

    response.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

    const unsubscribe = notificationBroker.subscribe(userId, (event) => {
      response.write(`event: notification\ndata: ${JSON.stringify(event)}\n\n`);
    });

    const heartbeat = setInterval(() => {
      response.write(': heartbeat\n\n');
    }, SSE_HEARTBEAT_MS);
    heartbeat.unref?.();

    const cleanup = () => {
      clearInterval(heartbeat);
      unsubscribe();
    };

    request.on('close', cleanup);
    request.on('error', cleanup);
  }
}
