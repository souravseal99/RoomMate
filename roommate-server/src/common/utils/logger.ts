import crypto from 'crypto';
import pino from 'pino';
import pinoHttp from 'pino-http';
import type { IncomingMessage } from 'http';

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';
const axiomToken = process.env.AXIOM_TOKEN?.trim();
const axiomDataset = process.env.AXIOM_DATASET?.trim();
const hasAxiom = Boolean(axiomToken && axiomDataset && !isTest);

function redactUrlToken(rawUrl?: string): string {
  if (!rawUrl) return '';
  return rawUrl.replace(/([?&]token=)[^&]+/gi, '$1[REDACTED]');
}

function buildTransport() {
  if (isTest) return undefined;

  // Ship structured JSON logs to Axiom in an async worker thread when configured
  if (hasAxiom) {
    return {
      target: '@axiomhq/pino',
      options: {
        dataset: axiomDataset,
        token: axiomToken,
      },
    };
  }

  // Pretty colorized single-line logs in local development
  if (!isProduction) {
    return {
      target: 'pino-pretty',
      options: {
        colorize: true,
        singleLine: true,
        translateTime: 'SYS:HH:MM:ss',
        ignore: 'pid,hostname',
      },
    };
  }

  return undefined;
}

/**
 * Shared singleton Pino logger for roommate-server.
 * - Dev: colorized single-line pretty output via pino-pretty
 * - Prod/Staging with AXIOM_TOKEN + AXIOM_DATASET: async export to Axiom
 * - Prod without Axiom: fast single-line structured JSON to stdout
 * - Test: silent by default unless LOG_LEVEL is explicitly set
 */
export const logger = pino({
  level: process.env.LOG_LEVEL || (isTest ? 'silent' : isProduction ? 'info' : 'debug'),
  base: isProduction ? { service: 'roommate-server' } : undefined,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["x-csrf-token"]',
      'req.headers["x-dev-seed-secret"]',
      '*.password',
      '*.currentPassword',
      '*.newPassword',
      '*.token',
      '*.refreshToken',
      '*.accessToken',
    ],
    censor: '[REDACTED]',
  },
  transport: buildTransport(),
});

/**
 * Compact HTTP request logger middleware (replaces morgan).
 * - Skips noisy /health & /health/ready probes
 * - Generates/reuses a short request ID (`reqId`)
 * - Redacts query-string `?token=` values
 */
export const httpLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage) => {
    const existing = req.headers['x-request-id'];
    if (typeof existing === 'string' && existing.trim()) return existing;
    return crypto.randomUUID().slice(0, 8);
  },
  autoLogging: {
    ignore: (req: IncomingMessage) => {
      const url = (req.url || '').split('?')[0];
      return url === '/health' || url === '/health/ready' || url === '/ready';
    },
  },
  customSuccessMessage: (req, res, responseTime) => {
    const url = redactUrlToken(req.url);
    return `${req.method} ${url} ${res.statusCode} in ${responseTime}ms`;
  },
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: redactUrlToken(req.url),
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});

export function createModuleLogger(moduleName: string) {
  return logger.child({ module: moduleName });
}

export default logger;
