import 'dotenv/config'; // To explicitly load .env the moment this file is loaded
import App from '@src/App';
import { env } from '@src/common/utils/env';
import logger from '@common/utils/logger';

async function start(): Promise<void> {
  const appInitialized = true;

  if (appInitialized) {
    const server = await App.start();

    server.listen(env('APP_PORT'), () => {
      logger.info({ port: env('APP_PORT') }, 'RoomMate server started');
    });
  } else {
    logger.fatal('Could not initialize app so that start could occur');
  }
}

start();
