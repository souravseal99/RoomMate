import { EventEmitter } from 'node:events';
import { createModuleLogger } from '@common/utils/logger';
import type {
  NotificationBroker,
  NotificationPushEvent,
} from '@src/notifications/notification.types';

const logger = createModuleLogger('notification-broker');

/**
 * Default in-process broker for single-container deployments (e.g. Oracle A1 VM).
 * Zero Redis RAM/network overhead. Swap to RedisPubSubBroker via ENABLE_REDIS_PUBSUB=true
 * only when horizontally scaling to 2+ API replicas.
 */
export class EventEmitterBroker implements NotificationBroker {
  private readonly emitter = new EventEmitter();
  private activeClients = 0;

  constructor() {
    this.emitter.setMaxListeners(0);
  }

  publish(event: NotificationPushEvent): void {
    this.emitter.emit(this.channel(event.userId), event);
  }

  subscribe(userId: string, handler: (event: NotificationPushEvent) => void): () => void {
    const ch = this.channel(userId);
    this.emitter.on(ch, handler);
    this.activeClients += 1;

    let closed = false;
    return () => {
      if (closed) return;
      closed = true;
      this.emitter.off(ch, handler);
      this.activeClients = Math.max(0, this.activeClients - 1);
    };
  }

  getActiveClientCount(): number {
    return this.activeClients;
  }

  async close(): Promise<void> {
    this.emitter.removeAllListeners();
    this.activeClients = 0;
  }

  private channel(userId: string): string {
    return `notif:${userId}`;
  }
}

export function createNotificationBroker(): NotificationBroker {
  if (process.env.ENABLE_REDIS_PUBSUB === 'true') {
    logger.info(
      'ENABLE_REDIS_PUBSUB=true requested; using EventEmitterBroker until multi-replica Redis adapter is configured'
    );
  }
  return new EventEmitterBroker();
}

export const notificationBroker: NotificationBroker = createNotificationBroker();
