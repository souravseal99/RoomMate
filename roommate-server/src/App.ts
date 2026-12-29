import express, { type Express } from 'express';
import { createServer, Server as HTTPServer } from 'http';
import { httpLogger, logger } from '@common/utils/logger';
import routes from '@src/routes';
import errorHandler from '@common/middlewares/errorHandlder';
import validationErrorHandler from '@common/middlewares/validationErrorHandler';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { doubleCsrfProtection } from '@common/middlewares/csrf';
import { globalLimiter } from '@common/middlewares/rateLimiter';
import { BODY_SIZE_LIMIT, getAllowedOrigins } from '@src/common/config';

class App {
  app: Express;
  server: HTTPServer;

  constructor() {
    this.app = express();
    // Trust reverse proxy hops (default 1 for Caddy; set 2 in prod behind Vercel + Caddy)
    const parsedHops = Number.parseInt(process.env.TRUST_PROXY_HOPS || '1', 10);
    const trustProxyHops = Number.isFinite(parsedHops) && parsedHops >= 0 ? parsedHops : 1;
    this.app.set('trust proxy', trustProxyHops);
    this.server = createServer(this.app);
  }

  async start(): Promise<HTTPServer> {
    /**
     * CORS Configuration
     * Must be initialized before routes to ensure preflight requests are handled correctly.
     * Restricts API access to authorized client origins for local development and production.
     */
    const allowedOrigins = getAllowedOrigins();

    this.app.use(
      cors({
        origin: allowedOrigins,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
        allowedHeaders: [
          'Content-Type',
          'Authorization',
          'X-Session-Id',
          'X-CSRF-Token',
          'x-csrf-token',
        ],
      })
    );

    // Then register other middlewares
    this.middlewares();

    // Routes
    this.routes();

    // Validation middleware
    this.app.use(validationErrorHandler);

    // Global error middleware
    this.app.use(errorHandler);

    logger.info('RoomMate server starting: enabling routing and middleware');

    return this.server;
  }

  routes(): void {
    this.app.use(routes);
  }

  middlewares(): void {
    //NOTE - HTTP Security Headers (CWE-693)
    this.app.use(
      helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
      })
    );

    //NOTE - Structured HTTP Request Logger (Pino, skips /health & redacts ?token=)
    this.app.use(httpLogger);

    //NOTE - Global Rate Limiter (Token Bucket, skips /health)
    this.app.use(globalLimiter);

    //NOTE - req body parsers with explicit size caps
    this.app.use(express.json({ limit: BODY_SIZE_LIMIT }));
    this.app.use(express.urlencoded({ extended: true, limit: BODY_SIZE_LIMIT }));

    //NOTE - cookie parser
    this.app.use(cookieParser());

    //NOTE - CSRF protection middleware (Double Submit Cookie HMAC pattern)
    this.app.use(doubleCsrfProtection);
  }
}

export default new App();
