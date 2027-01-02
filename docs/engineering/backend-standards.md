# Backend Engineering Standards (`roommate-server`)

Distilled standards for the RoomMate Express API. Stack: Node.js (>=20), TypeScript, Express 5, Prisma 6, PostgreSQL 15, Vitest 4, `express-validator`, `csrf-csrf`, `http-status-codes`.

## 1. Strict 3-Tier Architecture

Every feature domain follows `Routes -> Controller -> Service -> Repository`:

| Layer          | File Pattern      | Responsibility                                                                            | Forbidden                                                    |
| -------------- | ----------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| **Routes**     | `*.routes.ts`     | Map paths and mount middlewares (`ensureAuthenticated`, `authorizeHousehold`, validators) | Business logic, Prisma queries, sending HTTP responses       |
| **Controller** | `*.controller.ts` | Read `req` inputs, call Service, send `res.status(status).json({ message, data })`        | Importing `@common/utils/prisma`, calculating business logic |
| **Service**    | `*.service.ts`    | Pure business logic, permission checks, calculations, return `ApiResponse.success/error`  | Accepting Express `req`/`res`, raw SQL, HTTP headers         |
| **Repository** | `*.repo.ts`       | Prisma queries via `@common/utils/prisma` singleton, `$transaction` blocks                | HTTP status codes, request parsing, unrelated domain logic   |

## 2. Multi-Tenant Household Isolation

- Each **Household** is a strict security boundary. Prevent cross-household data leakage.
- Mount `ensureAuthenticated` on every non-public route.
- Mount `authorizeHousehold()` on member routes and `authorizeHousehold({ requireAdmin: true })` on admin-only routes (update settings, delete household, etc.).
- Never trust client-supplied `userId`; always extract it from `req.user` (populated by `ensureAuthenticated`).

## 3. Auth, Sessions & CSRF

- **Tokens**: Short-lived JWT access token (in-memory on client, `Authorization: Bearer`) + rotated refresh token stored in PostgreSQL `Session` table (`httpOnly`, `secure` cookie).
- **Multi-tab sync**: Scope refresh token checks to `(userId, sessionId)` using the `X-Session-Id` header.
- **CSRF**: Double-submit cookie HMAC (`csrf-csrf`) is active by default. Only genuinely public/handshake endpoints belong in `skipCsrfProtection` (`/auth/login`, `/auth/register`, `/auth/csrf-token`, `/health`, `/dev/seed`).
- **Cookies**: Use `sameSite: "none"` in production (`secure: true`) and `"lax"` in local development.

## 4. Database & Prisma Rules

- Always import the shared singleton from `@common/utils/prisma`. Never call `new PrismaClient()` in feature code.
- Wrap multi-table writes (such as cascading deletes or expense + splits) inside `prisma.$transaction`.
- Guard `prisma/seed.ts` against running on production and use `upsert` in `--idempotent` mode.

## 5. Validation & Error Handling

- Validate every mutation payload with `express-validator` chains + `validationErrorHandler`.
- Use `ApiError(statusCode, message, errors)` for thrown errors and `ApiResponse.success/error` for service returns.
- Use `StatusCodes` enums from `http-status-codes` instead of magic numbers.
- Strip sensitive fields (like `password`) via `sanitizeUser` before returning user data.

## 6. Structured Logging (Pino)

- Always use `logger` (or `createModuleLogger("<domain>")`) from `@common/utils/logger`. Do **not** use `console.log` / `console.error` or `morgan`.
- Secrets (`authorization`, `cookie`, `password`, `token`, `x-csrf-token`, `x-dev-seed-secret`) and `?token=` query params are auto-redacted.
- Health probes (`/health`, `/health/ready`, `/ready`) are excluded from HTTP auto-logging to prevent noise.

| Level   | Number | When to Use                                               |
| ------- | ------ | --------------------------------------------------------- |
| `error` | `50`   | Unexpected failures, 500s, DB/Redis initialization errors |
| `warn`  | `40`   | Rate limits, retries, recoverable warnings                |
| `info`  | `30`   | Server boot, key lifecycle events, HTTP request summaries |
| `debug` | `20`   | Local troubleshooting details (`LOG_LEVEL=debug`)         |

When debugging pasted JSON logs, filter by `reqId`, `module`, or `level` (`50` for errors).

## 7. Testing Standards (Vitest)

- Place tests under `src/__tests__/<domain>/` mirroring `src/<domain>/` (enforced by `scripts/check-guardrails.mjs`). Split test files over ~350 lines by concern (`<module>.<concern>.test.ts`).
- **Path alias imports**: Always prefer `@src/*`, `@common/*`, `@generated/*`, `@types/*`, and `@config/*` over deep relative imports (`../../..`).
- Test pure utilities thoroughly, mock `@common/utils/prisma` in repo tests, and mock repos in service tests.
- Call `vi.clearAllMocks()` in `beforeEach`.
- For financial split logic (`calculateBalance`), include conservation invariant tests ensuring total debits equal total credits (sum of net balances is `0`).
