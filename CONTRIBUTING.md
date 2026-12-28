# Contributing to RoomMate

Welcome! Here is the short, practical guide to setting up RoomMate, running everyday commands, and shipping clean PRs. Follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all interactions.

## Repo Map

```text
RoomMate/
├── roommate-app/      # React 19, Vite 7, Tailwind v4, shadcn/ui, Playwright E2E
├── roommate-server/   # Express 5, Prisma 7, PostgreSQL 15, Redis 7, Vitest 4
├── deploy/            # Production/dev Compose, Caddyfile, backup script
├── infra/             # OpenTofu/Terraform OCI config
└── docker-compose.yml # Local dev stack (Compose Watch + Dozzle)
```

Deep-dive docs: [AGENTS.md](AGENTS.md) · [lld-playbook.md](docs/engineering/lld-playbook.md) · [testing-playbook.md](docs/engineering/testing-playbook.md) · [guardrails.md](docs/engineering/guardrails.md) · [auth-and-rate-limiting.md](docs/engineering/auth-and-rate-limiting.md)

---

## 1. Local Setup (Docker, Recommended)

**Prerequisites:** Git, **Node 24** (`.nvmrc`, min `>=22.13.0`), **pnpm 11**, Docker Desktop.

```bash
git clone https://github.com/<YOUR-USERNAME>/RoomMate.git && cd RoomMate
git remote add upstream https://github.com/souravseal99/RoomMate.git

nvm use                 # selects Node 24
corepack enable pnpm    # one-time if using Corepack
pnpm install
pnpm run setup          # creates .env files, git hooks & Prisma client
pnpm dev                # starts full stack via Docker Compose Watch
```

**Local Dev Tools:**

| Tool              | URL / Command                                  | Notes                                  |
| ----------------- | ---------------------------------------------- | -------------------------------------- |
| **Frontend**      | `http://localhost:5173`                        | Vite HMR                               |
| **Backend API**   | `http://localhost:5000`                        | Express 5 (`/health`, `/health/ready`) |
| **Scalar Docs**   | `http://localhost:5000/docs` (`/openapi.json`) | Interactive API explorer (dev-only)    |
| **Dozzle Logs**   | `http://localhost:9999`                        | Live Docker logs (dev-only)            |
| **Prisma Studio** | `pnpm run db:studio` (`http://localhost:5555`) | DB table browser                       |
| **PostgreSQL**    | `localhost:5432`                               | Inside Docker network the host is `db` |

> **Using Docker? Run DB commands inside `server`.** Host terminal cannot resolve `@db:5432` directly:
>
> ```bash
> docker compose exec server pnpm run db:migrate:status
> docker compose exec server pnpm run db:migrate:deploy
> docker compose exec server pnpm run db:seed
> ```
>
> _(Running natively without Docker? Set `DATABASE_URL` to `@localhost:5432`, then run `pnpm run db:generate && pnpm run db:migrate && pnpm run db:seed`, `pnpm run dev:server`, and `pnpm run dev:app`.)_

---

## 2. Everyday Commands

| Command                            | Purpose                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev` / `pnpm run dev:build`  | Start stack / rebuild images without wiping DB volume                          |
| `pnpm run db:migrate`              | Create & apply a new Prisma migration locally (`migrate dev`)                  |
| `pnpm run db:migrate:status`       | Check applied vs pending migrations (read-only)                                |
| `pnpm run db:migrate:deploy`       | Apply committed migrations only (CI/prod safe)                                 |
| `pnpm run db:seed`                 | Idempotent seed (`upsert`, never wipes existing data)                          |
| `pnpm run db:flush:dev`            | Local-only destructive reset + re-seed (blocked on remote hosts)               |
| `pnpm run format` / `format:check` | Prettier format / check                                                        |
| `pnpm run lint`                    | **OXLint** across both workspaces                                              |
| `pnpm run type-check`              | Parallel **TypeScript 7** check (`roommate-app` & `roommate-server`)           |
| `pnpm test`                        | **Vitest** backend suite (`test:watch`, `test:coverage` also available)        |
| `pnpm test:e2e:core`               | **Playwright** primary `@core` UI flows (`test:e2e:regression`, `test:e2e:ui`) |

---

## 3. Seeded Dev Accounts

| Email                 | Password       | Role           | Household                 | Invite Code              |
| --------------------- | -------------- | -------------- | ------------------------- | ------------------------ |
| `alex@roommate.dev`   | `Password123!` | Admin          | Beachside Villa           | `BEACH2026`              |
| `taylor@roommate.dev` | `Password123!` | Member         | Beachside Villa           | `BEACH2026`              |
| `jordan@roommate.dev` | `Password123!` | Admin / Member | Downtown Loft / Beachside | `LOFT2026` / `BEACH2026` |
| `morgan@roommate.dev` | `Password123!` | Member         | Downtown Loft             | `LOFT2026`               |
| `casey@roommate.dev`  | `Password123!` | Member         | Downtown Loft             | `LOFT2026`               |

_(For `POST /dev/seed`, set `NODE_ENV=development`, `ENABLE_DEV_SEED=true`, and pass `x-dev-seed-secret`.)_

---

## 4. Workflow (Issue to PR)

1. **Claim an issue**: No `/assign`, `/claim`, or `.take` commands. Comment with a 1-2 line approach. **One issue at a time** until your PR is merged.
2. **Branch from `develop`**:
   ```bash
   git checkout develop && git pull upstream develop
   git checkout -b feat/issue-42-short-name   # or fix/issue-89-short-name
   ```
3. **Commit format**: `<keyword>: (<branch-name>) <lowercase summary>`
   Keywords: `feat`, `fix`, `refac`, `docs`, `test`, `chore`.
4. **Open PR against `develop`** (not `main`) and link the issue (`Closes #42`).

---

## 5. Rules That Actually Matter

**Frontend (`roommate-app`)**

- Never edit `src/components/ui/` (upstream shadcn/ui). Wrap or pass `className` instead.
- Use Tailwind semantic tokens (`bg-background`, `text-primary`, `border-border`). No raw hex colors or custom CSS.
- Server state via **TanStack Query v5**; forms via **React Hook Form + Zod**.
- Keep mobile bottom nav spacing in mind (`pb-24 md:pb-6`).

**Backend (`roommate-server`)**

- Strict layering: `Routes -> Controller -> Service -> Repo`. No Prisma in controllers; no `req`/`res` in services.
- Always protect household routes with `ensureAuthenticated` + `authorizeHousehold`. Use `req.user.userId`, never body-spoofed IDs.
- Use `logger` / `createModuleLogger("<domain>")` (Pino, never `console.*`). Update `roommate-server/src/docs/openapi.yaml` when routes change.
- **Prisma migrations**: keep them **backward-compatible** (add new columns first, drop old ones in a later PR). `migrate deploy` does not auto-reverse destructive changes on rollback.

_(Dozzle and Scalar `/docs` are local dev-only. For staging/prod Axiom log access, ping `@souravseal99`.)_

---

## 6. Before Opening a PR

- [ ] Targets **`develop`** and links the issue (`Closes #...`)
- [ ] Commits follow `<keyword>: (<branch-name>) <summary>`
- [ ] `pnpm run format:check`, `pnpm run lint`, `pnpm run type-check`, and `pnpm test` pass
- [ ] Screenshots/GIFs attached for UI changes
- [ ] No secrets, `.env` files, or unapproved protected-file edits

Stuck? Comment on your issue/PR or tag `@souravseal99`. Happy building!
