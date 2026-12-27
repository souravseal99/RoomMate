# RoomMate Security Audit

**Branch:** `release/v2.0.0` | **Last Verified:** December 2026

A quick, human-readable tracker of every security incident found, how it was fixed, and which technique was used.

---

## Summary Table

| ID          | Incident (What Went Wrong)                                                      | What We Fixed                                                                                                                                         | Technique Used                                            | Status                |
| ----------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------- |
| **VULN-01** | Users could read or delete data from other households by changing `householdId` | Added household membership and admin checks on every household route                                                                                  | Route middleware (`authorizeHousehold`) + RBAC            | **RESOLVED**          |
| **VULN-02** | Users could spoof `fromUserId` when recording a settlement                      | Bound the sender strictly to the logged-in user and validated payload                                                                                 | JWT identity binding + `settlementValidator`              | **RESOLVED**          |
| **VULN-03** | Users could pretend to be someone else (`paidById`) when adding an expense      | Bound `paidById` to `req.user.userId` and checked split members                                                                                       | Server-side identity binding                              | **RESOLVED**          |
| **VULN-04** | Refresh tokens were exposed and sessions could be hijacked                      | Moved refresh token to secure cookies, hashed tokens, and rotated per session                                                                         | `HttpOnly` + `SameSite` cookie + token hashing + rotation | **RESOLVED**          |
| **VULN-05** | Seed script could wipe production data on boot or accidental command            | Made `db:seed` safe by default; locked wiping to `db:flush:dev` on local hosts only (no `--force` bypass)                                             | Hostname **allowlist** + idempotent `upsert`              | **RESOLVED**          |
| **VULN-06** | Weak secret defaults and exposed config in Docker                               | Added fail-fast prod secret checks, `.env.example` templates, and `.dockerignore` files                                                               | Fail-fast config validation + `.dockerignore`             | **RESOLVED**          |
| **VULN-07** | Refresh token check kept running after detecting an invalid token               | Added early `return` on invalid or expired tokens                                                                                                     | Early-return control flow                                 | **RESOLVED**          |
| **VULN-08** | Raw database errors and stack traces leaked to API clients                      | Stripped internal error details in `errorHandler`, auth middleware, and `/health` in prod                                                             | Environment-aware error sanitization                      | **RESOLVED**          |
| **VULN-09** | Attackers could guess valid emails from login error messages or timing          | Returned one generic error (`"Invalid email or password"`) and matched hash timing                                                                    | Generic error + constant-time `DUMMY_BCRYPT_HASH`         | **RESOLVED**          |
| **VULN-10** | No protection against brute-force login or invite guessing                      | Added global and endpoint-specific rate limiters                                                                                                      | Token-bucket rate limiting (`express-rate-limit`)         | **RESOLVED**          |
| **VULN-11** | Missing browser security headers (CSP, XSS, framing)                            | Enabled `helmet` middleware globally in `App.ts`                                                                                                      | HTTP security headers (`helmet`)                          | **RESOLVED**          |
| **VULN-12** | Expense creation lacked route-level input validation                            | Added `createExpenseValidator` on `POST /expense/add` alongside `settlementValidator`                                                                 | Declarative request validation (`express-validator`)      | **RESOLVED**          |
| **VULN-13** | DB/Redis ports exposed publicly and server ran as `root` in Docker              | Bound dev DB/Redis ports to `127.0.0.1` and ran prod server container as non-root `USER node`                                                         | Localhost port binding + least-privilege user             | **RESOLVED**          |
| **VULN-14** | Outdated npm packages flagged with advisories                                   | Patched `vitest` to `4.1.12` (10 -> 6); remaining 6 are CLI/dev-only (`prisma`/`@prisma/config` + `nodemon`/`minimatch`) — clear via Prisma 7 post-v2 | Dependency patch (`npm audit` + Vitest 4.1.12)            | **PARTIAL (Post-v2)** |
| **VULN-15** | `/dev/seed` was reachable without auth and CSRF bypass was too loose            | Switched CSRF check to exact `Set.has` matching and locked `/dev/seed` behind env flag + secret header                                                | Exact-match allowlist + timing-safe secret check          | **RESOLVED**          |
| **VULN-16** | Leftover unused Express instance in `server.ts`                                 | Removed dead instance; `server.ts` only starts `App`                                                                                                  | Dead-code removal                                         | **RESOLVED**          |

---

## Ongoing Protection

- **Repo Guardrails:** `docs/engineering/guardrails.md` + `scripts/check-guardrails.mjs` (runs in both pre-commit and GitHub Actions CI).
- **Pre-Tool Agent Guard:** `.claude/settings.json` + `scripts/agent-guard.mjs`.
- **Owner Review:** `.github/CODEOWNERS` protects rules, hooks, CI, guardrails, and Prisma schema.
