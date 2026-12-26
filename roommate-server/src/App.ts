import express, { type Express } from "express";
import { createServer, Server as HTTPServer } from "http";
import morgan from "morgan";
import routes from "@src/routes";
import errorHandler from "@common/middlewares/errorHandlder";
import validationErrorHandler from "@common/middlewares/validationErrorHandler";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { doubleCsrfProtection } from "@common/middlewares/csrf";
import { globalLimiter } from "@common/middlewares/rateLimiter";
import { BODY_SIZE_LIMIT, getAllowedOrigins } from "@src/common/config";

class App {
  app: Express;
  server: HTTPServer;

  constructor() {
    this.app = express();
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
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        allowedHeaders: [
          "Content-Type",
          "Authorization",
          "X-Session-Id",
          "X-CSRF-Token",
          "x-csrf-token",
        ],
      }),
    );

    // Then register other middlewares
    this.middlewares();

    // Routes
    this.routes();

    // Validation middleware
    this.app.use(validationErrorHandler);

    // Global error middleware
    this.app.use(errorHandler);

    console.log(
      "info: Roommate App: Starting...enabling routing and middleware then continuing...",
    );

    return this.server;
  }

  routes(): void {
    this.app.use(routes);
  }

  middlewares(): void {
    //NOTE - HTTP Security Headers (CWE-693)
    this.app.use(
      helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
      }),
    );

    //NOTE - Logger middleware (redact query-string stream tokens)
    morgan.token("url-redacted", (req) => {
      const url = (req as express.Request).originalUrl || req.url || "";
      return url.replace(/([?&]token=)[^&]+/gi, "$1[REDACTED]");
    });
    this.app.use(
      morgan(
        ":method :url-redacted :status :response-time ms - :res[content-length]",
      ),
    );

    //NOTE - Global Rate Limiter (Token Bucket, skips /health)
    this.app.use(globalLimiter);

    //NOTE - req body parsers with explicit size caps
    this.app.use(express.json({ limit: BODY_SIZE_LIMIT }));
    this.app.use(
      express.urlencoded({ extended: true, limit: BODY_SIZE_LIMIT }),
    );

    //NOTE - cookie parser
    this.app.use(cookieParser());

    //NOTE - CSRF protection middleware (Double Submit Cookie HMAC pattern)
    this.app.use(doubleCsrfProtection);
  }
}

export default new App();
