import 'dotenv/config'; // To explicitly load .env the moment this file is loaded
import App from '@src/App';
import { env } from '@src/common/utils/env';
import logger from '@common/utils/logger';
import prisma from '@common/utils/prisma';
import { closeRedis } from '@common/utils/redis';
import { notificationBroker } from '@src/notifications/notification.broker';
import { startChoreReminderJob, stopChoreReminderJob } from '@src/notifications/choreReminder.job';
import type { Server as HTTPServer } from 'http';

const SHUTDOWN_TIMEOUT_MS = 10_000;

let activeServer: HTTPServer | null = null;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info({ signal }, 'Shutdown signal received: closing server gracefully');

  const forceExitTimer = setTimeout(() => {
    logger.fatal('Graceful shutdown timed out; forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  try {
    if (activeServer) {
      await new Promise<void>((resolve, reject) => {
        activeServer?.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    }

    stopChoreReminderJob();
    await Promise.allSettled([notificationBroker.close(), prisma.$disconnect(), closeRedis()]);
    clearTimeout(forceExitTimer);
    logger.info('Graceful shutdown complete');
    process.exit(0);
  } catch (error) {
    logger.error({ err: error }, 'Error during graceful shutdown');
    clearTimeout(forceExitTimer);
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

async function start(): Promise<void> {
  const appInitialized = true;

  if (appInitialized) {
    activeServer = await App.start();

    activeServer.listen(env('APP_PORT'), () => {
      startChoreReminderJob();
      logger.info({ port: env('APP_PORT') }, 'RoomMate server started');
    });
  } else {
    logger.fatal('Could not initialize app so that start could occur');
  }
}

start();
