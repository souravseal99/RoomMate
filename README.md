# RoomMate

**Shared living, without the awkward group-chat math.**

RoomMate is a full-stack web app built for flatmates, not spreadsheets. Split bills down to the last cent, rotate chores without passive-aggressive reminders, keep the shared pantry stocked, and nudge roommates gently when it actually matters — all inside one calm, multi-tenant workspace.

**[Nightly Build](https://roommate-app-nightly.vercel.app)** · **[Contributing](CONTRIBUTING.md)** · **[Engineering Standards](docs/engineering/lld-playbook.md)** · **[Issues](https://github.com/souravseal99/RoomMate/issues)** · **[License](LICENSE.md)**

---

## Why RoomMate?

Living with roommates breaks down in the same four places: _"who paid for Wi-Fi?"_, _"whose turn is the trash?"_, _"are we out of milk?"_, and _"did you actually send that transfer?"_.

RoomMate v2.0.0 puts all four on one shared board — with real-time updates, zero-sum math, and three themes (**Dark**, **White**, **Minimalist**) designed to feel like a calm home tool rather than an enterprise dashboard.

| Area                       | What you get                                                                                                                                                        |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Overview Dashboard**     | Glanceable balances, next chore punchcard, weekly rhythm, pantry health, activity feed, and a collapsible Kitchen Table plan.                                       |
| **Expenses & Bills**       | Atomic, remainder-preserving splits (`100 / 3 -> 33.34, 33.33, 33.33`), debt minimization, spend budgets, receipt vault, and sanitized CSV/JSON export.             |
| **Chores & Rota**          | Active house board, Fridge Magnet standings, swap/take-over flows, printable fridge poster, undo toasts, and real `Remind` notifications.                           |
| **Pantry & Shopping**      | Low-stock thresholds, restock command apron, collaborative in-store cart with undo, and one-tap checkout into household expenses.                                   |
| **Spaces (Multi-Tenant)**  | Create or join multiple households with invite codes, role-based access (`ADMIN` / `MEMBER`), roster management, and safe exit checks.                              |
| **Real-Time Nudges (SSE)** | Instant in-app notifications with leader-tab SSE streaming, sticky chore/payment nudges, auto-dissolve on completion, and an atomic 1/day nudge cooldown.           |
| **Auth & Security**        | Email/password + **Google & GitHub OAuth 2.0 (PKCE S256)**, first-party `/api` proxy (`SameSite=Lax`), CSRF double-submit cookies, and signed-in device management. |

---

## Built for Developers Who Care About Craft

If you love clean layering, fast toolchains, and zero guesswork when opening your first PR, RoomMate is set up to feel good from minute one:

- **Modern, fast stack:** `pnpm 11`, **TypeScript 7.1**, **OXLint** (milliseconds, zero ESLint bloat), **Prettier**, **Vite 7**, and **Vitest 4**.
- **Strict 3-tier backend:** `Routes -> Controller -> Service -> Repository`. Controllers never touch Prisma directly; services never take Express `req`/`res`.
- **Multi-tenant by default:** Every household route is protected by `ensureAuthenticated` + `authorizeHousehold`.
- **OpenAPI 3.1 parity:** All endpoints live in `roommate-server/src/docs/openapi.yaml` (interactive Scalar UI at `/docs` in dev) and are checked automatically by `scripts/check-guardrails.mjs`.
- **Safety guardrails built in:** Automated pre-commit checks block secret leaks, `prisma db push`, unmirrored backend tests, missing OpenAPI docs, and broken builds before they ever reach CI.

---

## Tech Stack

| Layer                           | Technologies                                                                                                                                                               |
| :------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend (`roommate-app`)**   | React 19, TypeScript 7, Vite 7, Tailwind CSS v4, `shadcn/ui`, TanStack Query v5, React Router v7, React Hook Form + Zod, `BroadcastChannel` multi-tab sync                 |
| **Backend (`roommate-server`)** | Node.js (>= 22.13), Express 5, TypeScript 7, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 15, Redis 7, `express-validator`, Pino, `csrf-csrf`, SSE                          |
| **Testing & Tooling**           | Vitest 4 (backend unit/integration), Playwright (feature-wise `@core` & `@regression` E2E), OXLint, Prettier, `pnpm`                                                       |
| **Hosting & Infra**             | Vercel (SPA + first-party `/api/*` rewrite), Oracle Cloud Always Free ARM64, Docker multi-stage builds, Caddy reverse proxy, GitHub Actions, OpenTofu/Terraform (`infra/`) |

---

## Quickstart (3 Commands)

### Prerequisites

- **Node.js** `>= 22.13.0` (Node 24 recommended — see `.nvmrc`)
- **pnpm** `11+` (`corepack enable`)
- **Docker Desktop** (recommended for one-command Postgres + Redis + live reload)

```bash
git clone https://github.com/souravseal99/RoomMate.git
cd RoomMate

# 1. Automated setup: env files, git hooks, DB boot, and seed data
pnpm run setup

# 2. Boot the full stack with watch/live reload
pnpm run dev
```

| Service                            | Local URL                           |
| :--------------------------------- | :---------------------------------- |
| Frontend App                       | `http://localhost:5173`             |
| Backend API                        | `http://localhost:5000`             |
| Interactive API Docs (Scalar, dev) | `http://localhost:5000/docs`        |
| Prisma Studio                      | `http://localhost:5555`             |
| PostgreSQL / Redis                 | `localhost:5432` / `localhost:6379` |

### Native (Without Docker)

```bash
# Terminal 1 — Backend
cd roommate-server && cp .env.example .env
pnpm install && pnpm run prisma:generate && pnpm run db:migrate && pnpm run db:seed && pnpm run dev

# Terminal 2 — Frontend
cd roommate-app && cp .env.example .env
pnpm install && pnpm run dev
```

---

## Everyday Commands

Run these from the repository root:

| Command                                      | What it does                                                       |
| :------------------------------------------- | :----------------------------------------------------------------- |
| `pnpm run dev`                               | Starts Docker stack (Postgres, Redis, API, client) with live watch |
| `pnpm run dev:app` / `pnpm run dev:server`   | Starts frontend or backend natively                                |
| `pnpm run check`                             | Runs `format:check`, `lint`, `type-check`, and `test` together     |
| `pnpm run lint` / `pnpm run lint:fix`        | Fast OXLint check / autofix across both workspaces                 |
| `pnpm run type-check`                        | Parallel TypeScript check for app and server                       |
| `pnpm test`                                  | Runs backend Vitest suite (`roommate-server`)                      |
| `pnpm run test:e2e:core`                     | Runs critical-path Playwright E2E specs                            |
| `pnpm run test:e2e:ui`                       | Opens Playwright interactive UI runner                             |
| `pnpm run db:migrate` / `pnpm run db:status` | Applies migrations / checks migration drift                        |
| `pnpm run db:seed`                           | **Wipes & re-seeds** local dev fixtures                            |
| `pnpm run db:seed:idempotent`                | Seeds base fixtures **without wiping** your manual test data       |
| `pnpm run db:studio`                         | Opens Prisma Studio                                                |

---

## Seeded Dev Accounts

After seeding, sign in at `http://localhost:5173` with any of these fixtures:

| Role     | Name         | Email                 | Password       | Household       |
| :------- | :----------- | :-------------------- | :------------- | :-------------- |
| `ADMIN`  | Alex Johnson | `alex@roommate.dev`   | `Password123!` | Beachside Villa |
| `MEMBER` | Taylor Smith | `taylor@roommate.dev` | `Password123!` | Beachside Villa |
| `MEMBER` | Jordan Lee   | `jordan@roommate.dev` | `Password123!` | Beachside Villa |
| `ADMIN`  | Jordan Lee   | `jordan@roommate.dev` | `Password123!` | Downtown Loft   |
| `MEMBER` | Morgan Davis | `morgan@roommate.dev` | `Password123!` | Downtown Loft   |
| `MEMBER` | Casey Miller | `casey@roommate.dev`  | `Password123!` | Downtown Loft   |

**Invite Codes:** `BEACH2026` (Beachside Villa) · `LOFT2026` (Downtown Loft)

---

## Project Layout

```text
RoomMate/
├── roommate-app/              # React 19 + Vite 7 + Tailwind v4 frontend
│   ├── src/pages/             # Dashboard, Expenses, Chores, Inventory, Households, Profile, Settings
│   ├── src/components/        # Feature components + frozen shadcn/ui primitives (src/components/ui/)
│   ├── src/hooks/             # TanStack Query hooks & SSE listeners
│   └── e2e/                   # Feature-wise Playwright E2E specs & API fixtures
├── roommate-server/           # Express 5 + Prisma 7 + PostgreSQL 15 API
│   ├── prisma/                # Schema, zero-data-loss migrations, and idempotent seeds
│   ├── src/<domain>/          # Strict Routes -> Controller -> Service -> Repository modules
│   ├── src/__tests__/         # Vitest suites mirroring src/<domain>/
│   └── src/docs/openapi.yaml  # Single source of truth for OpenAPI 3.1 docs
├── deploy/                    # Prod/dev Docker Compose, Caddyfile, backup script
├── infra/                     # OpenTofu/Terraform OCI provisioning
└── docs/engineering/          # LLD, testing, auth/rate-limit, frontend & backend standards
```

---

## What's Next

- **Passkeys (WebAuthn)** sign-in and device-bound credentials
- **Account Linking & Unlinking** (connect Google/GitHub or add a password with ownership proof)
- **O(1) Read Receipts** (`lastNotificationsReadAt` cursor)
- **Google Calendar sync** for chores & **OCR receipt scanning**

---

## Contributing

First-time contributors are very welcome. Whether you're fixing a rough edge, adding a Playwright flow, or tackling an issue:

1. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** and our **[Code of Conduct](CODE_OF_CONDUCT.md)**.
2. Grab an open issue tagged `good first issue` or `help wanted` on **[GitHub Issues](https://github.com/souravseal99/RoomMate/issues)**.
3. Branch from the active integration branch (`develop` or the release branch noted in the issue).
4. Run **`pnpm run check`** locally before opening your PR, and keep `roommate-server/src/docs/openapi.yaml` updated if you touch any route.

---

## License

Released under the **[GNU AGPL v3.0 License](LICENSE.md)**.
