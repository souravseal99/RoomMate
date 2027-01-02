# Auth & Rate Limiting Architecture

Quick reference for how authentication, sessions, and rate limiting work in RoomMate. Designed for fast onboarding and debugging.

## 1. Login & Session Flow

```mermaid
sequenceDiagram
    participant C as Client (React)
    participant API as Express Server
    participant DB as PostgreSQL (Prisma)

    C->>API: POST /auth/login (+ X-Session-Id, CSRF)
    API->>DB: UserRepo.getUserByEmail(email)
    Note over API: Always runs bcrypt.compare<br/>(uses DUMMY_BCRYPT_HASH if user missing)
    API->>DB: Replace session (SHA-256 hashed refreshToken)
    API-->>C: 200 { accessToken } + HttpOnly refresh cookie

    C->>API: API call (Authorization: Bearer accessToken)
    API-->>C: 401 (when accessToken expires)
    C->>API: POST /auth/refresh (cookie + X-Session-Id)
    API->>DB: Verify hash, expiry & grace window
    API-->>C: New accessToken (+ rotated refresh cookie)
```

## 2. Key Auth & Security Choices

| Mechanism                     | Why It Exists                                                                            | Where                                            |
| :---------------------------- | :--------------------------------------------------------------------------------------- | :----------------------------------------------- |
| **In-memory `accessToken`**   | Prevents XSS token theft from `localStorage`                                             | `roommate-app/src/lib/TokenStore.ts`             |
| **`HttpOnly` refresh cookie** | Browser sends it automatically; JS cannot read it                                        | `roommate-server/src/auth/refreshTokenSetter.ts` |
| **`X-Session-Id` header**     | Scopes sessions per tab/device so tabs stay independent                                  | `auth.controller.ts`, `session.repo.ts`          |
| **`DUMMY_BCRYPT_HASH`**       | Keeps invalid-email and wrong-password login timing constant (CWE-204)                   | `roommate-server/src/auth/auth.service.ts`       |
| **SHA-256 refresh hashes**    | DB compromise never exposes raw refresh tokens                                           | `roommate-server/src/auth/tokenCrypto.ts`        |
| **Rotation + Grace Window**   | RFC 6819: rotates token on refresh, tolerates concurrent in-flight calls briefly         | `roommate-server/src/auth/sessionPolicy.ts`      |
| **Reuse Detection**           | Presenting an old non-grace refresh token immediately revokes the session                | `roommate-server/src/auth/auth.service.ts`       |
| **Session Caps**              | `rememberMe` extends expiry up to `maxExpiresAt`; password change revokes other sessions | `auth.service.ts`, `sessionPolicy.ts`            |

## 3. Rate Limiting Architecture

Rate limiting uses an **atomic Redis Lua Token Bucket** with automatic fallback so a Redis outage never takes down the API.

- **Module layout** (`roommate-server/src/common/middlewares/rate-limiter/`):
  - `circuitBreaker.ts` — `CLOSED -> OPEN` after 3 failures; `HALF_OPEN` probe after 10s cooldown.
  - `tokenBucketStore.ts` — Redis Lua script + bounded in-memory LRU fallback (`10,000` keys max).
  - `joinLockout.ts` — Tracks failed household join codes (`5` failures in `15m` -> `30m` lockout).
  - `policies.ts` — Shared `createRateLimiterPolicy()` factory exporting all 9 limiters.
  - `rateLimiter.ts` — Thin re-export barrel keeping `@common/middlewares/rateLimiter` stable.

### Configured Policies

| Policy                 | Limit | Window | Key                            | Prefix          |
| :--------------------- | :---- | :----- | :----------------------------- | :-------------- |
| `globalLimiter`        | `120` | `1m`   | IP (skips `/health`, `/ready`) | `rl:global:`    |
| `authAccountLimiter`   | `5`   | `15m`  | SHA-256(`email`)               | `rl:auth_acc:`  |
| `authIpLimiter`        | `30`  | `15m`  | IP                             | `rl:auth_ip:`   |
| `authRegisterLimiter`  | `5`   | `15m`  | IP                             | `rl:auth_reg:`  |
| `csrfTokenLimiter`     | `20`  | `1m`   | IP                             | `rl:csrf:`      |
| `authRefreshLimiter`   | `10`  | `1m`   | IP                             | `rl:refresh:`   |
| `inviteLookupLimiter`  | `10`  | `1m`   | IP                             | `rl:invite:`    |
| `authenticatedLimiter` | `300` | `1m`   | `usr:<userId>` (IP fallback)   | `rl:auth_user:` |
| `devSeedLimiter`       | `2`   | `1m`   | IP                             | `rl:dev_seed:`  |

## 4. Quick Debugging Tips

- **`401` loops**: Check `X-Session-Id` header, cookie `Secure`/`SameSite` flags (`USE_SECURE_COOKIE=false` locally), and `JWT_SECRET` / `JWT_REFRESH_SECRET`.
- **`429` unexpectedly**: Inspect `Retry-After` / `retryAfterSeconds` and check Redis connectivity (logs emit `Circuit breaker tripped to OPEN` when falling back to memory).
- **Known follow-ups**: Share a single `CircuitBreaker` instance across all policies, wrap IP keys with `ipKeyGenerator` for IPv6 subnet safety, and switch `login` session replace to a single atomic `upsert`.
