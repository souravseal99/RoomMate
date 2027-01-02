# RoomMate Agent Rules (Master)

Single source of truth for every coding agent working in this repository (Antigravity, Claude Code, Gemini CLI, OpenCode, Copilot).

Read this file first before planning, editing, or reviewing code.

## Repository Map

| Path                | Stack                                                                                              | Rules                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `roommate-app/`     | React 19, TypeScript, Vite 7, Tailwind CSS v4, shadcn/ui, TanStack Query v5, Zod + React Hook Form | `roommate-app/AGENTS.md`, `docs/engineering/frontend-standards.md`   |
| `roommate-server/`  | Node.js (>=20), TypeScript, Express 5, Prisma 6, PostgreSQL 15, Vitest 4                           | `roommate-server/AGENTS.md`, `docs/engineering/backend-standards.md` |
| `docs/engineering/` | Shared LLD playbook and distilled standards                                                        | Read the relevant doc before implementing                            |

## Non-Negotiable Rules

### UI, Styling, and HTML

- Use **Tailwind CSS utility classes only**. Do **not** add custom CSS files, `<style>` blocks, or ad-hoc CSS rules.
- Use **RoomMate semantic theme tokens** (`bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, etc.). Never hardcode raw hex colors in JSX.
- Do **not** modify HTML files (such as `roommate-app/index.html`) unless the task explicitly requires it.
- Do **not** edit files inside `roommate-app/src/components/ui/` (upstream shadcn/ui primitives). Customize via `className` or domain wrapper components.
- Always reuse official shadcn/ui primitives instead of writing hand-rolled buttons, inputs, modals, or skeletons.

### Architecture and Code Quality

- Follow strict 3-tier backend layering: `Routes -> Controller -> Service -> Repository`.
- Never import `@common/utils/prisma` inside a controller or pass Express `req`/`res` into a service.
- Enforce multi-tenant household isolation (`ensureAuthenticated` + `authorizeHousehold`) on every household resource route.
- **OpenAPI parity (mandatory)**: Every new or modified API route in `roommate-server/src/**/*.routes.ts` must be documented in `roommate-server/src/docs/openapi.yaml` in the same commit/PR (enforced by `scripts/check-guardrails.mjs` locally and in CI).
- **Path alias imports**: Prefer configured aliases over deep relative imports (`../../..`). Frontend: `@/*`. Backend: `@src/*`, `@common/*`, `@generated/*`, `@types/*`, `@config/*`.
- **Backend test layout**: Mirror `src/<domain>/` under `src/__tests__/<domain>/` (enforced by `scripts/check-guardrails.mjs`). Split test files above ~350 lines by concern (`<module>.<concern>.test.ts`).
- Apply **OOP, SOLID, and DRY** principles: single responsibility per class/function, reuse existing helpers/utilities before writing new ones, no copy-pasted business logic.
- Use clear, consistent identifier naming (see `docs/engineering/lld-playbook.md`).
- Keep changes minimal and scoped to the task. Do not refactor unrelated code.
- **Coding tasks — minimal/YAGNI mode**: Reuse existing helpers/components, prefer standard platform features, and avoid extra abstractions, wrappers, or speculative "for later" code. _(Do **not** apply minimal/terse mode during discussion, planning, or architecture-review phases, including any prompt containing `"discuss"` or `"plan"`. Stay thorough and open-ended there.)_
- **AI Spec-Driven TDD (Testing Trophy)**: For backend logic, services, pure utilities, and bugfixes, write a failing **behavior-focused** test first (Vitest, or Playwright for critical multi-step flows), implement the minimal fix to turn it green, then refactor. Do not chase coverage % or write mock-heavy implementation-detail tests. Human contributors on small UI/docs/`good first issue` PRs are **not** hard-blocked by TDD automation.

### Before Coding (LLD Check)

Read `docs/engineering/lld-playbook.md` and quickly verify:

1. Scope: which files/modules change, and which stay untouched.
2. Reuse (DRY): which existing helpers, hooks, services, or UI primitives already exist.
3. Contracts: input/output types, DTOs, Zod or `express-validator` schemas, and error cases.
4. Layering: every piece sits in its proper layer.
5. Edge cases and tests: auth, cross-household/cross-user isolation, idempotency (safe retries), atomic transactions, empty/error UI states, and unit tests.

### Guardrails (Require Explicit Approval)

Do **not** perform any of these without explicit user approval in the current session (full list: `docs/engineering/guardrails.md`):

- **No DB schema changes**: Do not edit `prisma/schema.prisma`, `prisma/migrations/**`, or run `prisma migrate` / `prisma db push`.
- **No outward / mutating Git commands**: Read-only commands (`git status`, `git log`, `git diff`, `git show`) are allowed. Do not run `git push`, `git rebase` (never rebase already-pushed commits), `git commit`, `git reset`, `git checkout`, `git merge`, or `git clean`.
- **No package installs**: Do not run `npm install` / `npm i` / `npm uninstall` or modify dependencies in `package.json`.
- **No secrets / `.env` access (use `.env.example` by default)**: Never read, print, edit, or commit real `.env*`, `*.tfvars`, `*.pem`, `*.key`, or SSH private keys. Reading `.env.example` (and other `*.example` templates) **is allowed** and must be the **default first source** for any question about env variables or key names (never real values). Users must enter real secrets manually. If a user pastes a secret into chat, warn them to rotate it and never write it into tracked files.
- **No destructive or bypass actions**: No `rm -rf`, `docker compose down -v`, `--no-verify`, `eslint-disable`, `@ts-ignore`, or `@ts-nocheck`.
- **No protected config edits**: Do not edit `Dockerfile`, `docker-compose.yml`, `vercel.json`, `.github/workflows/**`, or `prisma/seed.ts` wipes.
- **No security regressions**: Never add CSRF bypasses (`skipCsrfProtection`), spoof `paidById`/`fromUserId`/`userId` from `req.body`, leak raw DB errors, or add user-enumeration endpoints.

## Required Verification Commands

Run the relevant checks from repo root before finishing:

| Command                | Purpose                               |
| ---------------------- | ------------------------------------- |
| `npm run lint`         | ESLint across app and server          |
| `npm run format:check` | Prettier formatting check             |
| `npm run type-check`   | TypeScript check for both workspaces  |
| `npm test`             | Vitest test suite (`roommate-server`) |

## Detailed References

- `docs/engineering/lld-playbook.md` — OOP, SOLID, DRY, identifier naming, good vs bad examples, and LLD checklist.
- `docs/engineering/testing-playbook.md` — Vitest 4, AAA pattern, typed mock factories, multi-tenant security coverage, and test checklist.
- `docs/engineering/auth-and-rate-limiting.md` — Concise login/session flow, security design, and Redis rate-limiter architecture.
- `docs/engineering/frontend-standards.md` — Distilled frontend, Tailwind v4 theming, state, forms, and security standards.
- `docs/engineering/backend-standards.md` — Distilled backend layering, auth/CSRF, Prisma, validation, and testing standards.
- `roommate-server/src/docs/openapi.yaml` — Centralized OpenAPI 3.1 API docs (served by Scalar at `/docs` in dev; keep updated when routes change).
