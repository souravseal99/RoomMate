# RoomMate Backend Rules (`roommate-server`)

These rules supplement the root `AGENTS.md`. Full reference: `../docs/engineering/backend-standards.md`.

## Hard Layering Rules

Strictly follow `Routes -> Controller -> Service -> Repository`:

- **Routes (`*.routes.ts`)**: Map paths and mount middlewares (`ensureAuthenticated`, `authorizeHousehold`, validators). No business logic or Prisma.
- **Controller (`*.controller.ts`)**: Extract `req` inputs, call Service, return `res.status(status).json({ message, data })`. Never import `@common/utils/prisma`.
- **Service (`*.service.ts`)**: Pure business logic, role checks, calculations, call Repositories, return `ApiResponse.success(...)` or `ApiResponse.error(...)`. Never accept `req`/`res`.
- **Repository (`*.repo.ts`)**: Prisma queries via `@common/utils/prisma` singleton and atomic `$transaction` blocks. No HTTP concerns.

## Security & Tenancy Rules

- Mount `ensureAuthenticated` on every non-public endpoint.
- Mount `authorizeHousehold()` (or `{ requireAdmin: true }`) on every household resource route.
- Never trust client-supplied `userId`; always read the authenticated user from `req.user`.
- Strip sensitive fields (like `password`) from responses via `sanitizeUser`.
- Keep CSRF double-submit cookie protection enabled; only add genuinely public endpoints to `skipCsrfProtection`.

## Data, Validation & Testing Rules

- Never instantiate `new PrismaClient()`; always import the singleton from `@common/utils/prisma`.
- Wrap multi-table writes in `prisma.$transaction`.
- Validate mutation payloads with `express-validator` and `validationErrorHandler`.
- Throw `ApiError` (not generic `Error`) for handled error cases.
- Use `StatusCodes` from `http-status-codes` instead of magic numbers.
- Add or update Vitest unit tests under `src/__tests__/` for business logic, error paths, and financial invariants.
- **API docs**: Update `src/docs/openapi.yaml` (served via Scalar at `/docs` in dev) whenever you add, modify, or remove an endpoint. Keep entries compact (method, URL, auth/headers, request body, 1-line summary).
- **Logging**: Use `logger` / `createModuleLogger` from `@common/utils/logger` (Pino), never `console.*` or `morgan`. Levels: `50=error`, `40=warn`, `30=info`, `20=debug`. Filter pasted JSON logs by `reqId`, `module`, or `level`.
