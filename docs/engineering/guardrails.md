# Repository Guardrails

These guardrails protect RoomMate from accidental breakage, security regressions, and unauthorized changes. They apply to every developer and every coding agent.

## 1. Approval-Required Rules (Never Run or Edit Without Explicit Approval)

| #   | Guardrail                              | Blocked Without Approval                                                                                                                                                                                                                                                                             |
| --- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **No DB schema changes**               | Editing `roommate-server/prisma/schema.prisma`, `roommate-server/prisma/migrations/**`, running `prisma migrate` or `prisma db push`                                                                                                                                                                 |
| 2   | **No outward / mutating Git commands** | Read-only view commands (`git status`, `git log`, `git diff`, `git show`) are allowed. Running `git push` (especially force push), `git rebase` (never rebase already-pushed commits), `git commit`, `git reset`, `git checkout`, `git merge`, `git clean`, or `git pull` requires explicit approval |
| 3   | **No package installs**                | Running `npm install`, `npm i`, `npm uninstall`, `yarn add`, `pnpm add`, or editing dependencies in `package.json` / `package-lock.json`                                                                                                                                                             |

## 2. Core Safety & Code Quality Guardrails

| #   | Guardrail                      | Purpose                                                                                                                                                                                                                                                       |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4   | **No `.env` or secrets touch** | Never read, print, edit, or commit `.env` files, API keys, or JWT secrets (`.env.example` is allowed)                                                                                                                                                         |
| 5   | **No destructive commands**    | Block `rm -rf`, `docker compose down -v`, `DROP TABLE`, `TRUNCATE TABLE`, and destructive production seed wipes                                                                                                                                               |
| 6   | **No protected-file edits**    | Protect `roommate-app/src/components/ui/**`, `roommate-app/index.html`, `roommate-server/prisma/migrations/**`, and `.github/workflows/**`                                                                                                                    |
| 7   | **No check-bypassing**         | Block `--no-verify`, `eslint-disable`, `@ts-ignore`, and `@ts-nocheck`                                                                                                                                                                                        |
| 8   | **No architecture violations** | Block `@common/utils/prisma` in `*.controller.ts`, `new PrismaClient()` outside `prisma.ts`, raw hex colors in JSX (`-[#xxxxxx]`), and new custom CSS files                                                                                                   |
| 14  | **Playwright E2E structure**   | Organize specs by feature (`e2e/specs/<feature>/`) and API seeders by feature (`e2e/fixtures/api/<feature>.api.ts`). Keep `@core` and `@regression` as **tags** (not folders) so `playwright test --grep @core` runs in PR CI and the full suite runs nightly |
| 15  | **Path alias imports**         | Prefer configured path aliases over deep relative imports (`../../..`). App: `@/*`. Server: `@src/*`, `@common/*`, `@generated/*`, `@types/*`, `@config/*`.                                                                                                   |
| 16  | **Backend test layout**        | Mirror `roommate-server/src/<domain>/` under `src/__tests__/<domain>/` (enforced by `check-guardrails.mjs`; exceptions: `integration`, `routes`, `helpers`). Split files over ~350 lines into `<module>.<concern>.test.ts` and reuse domain `factories.ts`.   |

## 3. RoomMate Security Guardrails (From `SECURITY_AUDIT.md`)

| #   | Guardrail                           | Purpose                                                                                                             |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 9   | **No auth/CSRF bypass edits**       | Require approval before adding routes to `skipCsrfProtection` or using loose `endsWith` path matching               |
| 10  | **No identity spoofing**            | Never trust `paidById`, `fromUserId`, or `userId` from `req.body`; bind identity to `req.user.userId`               |
| 11  | **No raw error or user leaks**      | Never leak raw DB errors in API responses/`/health` and never re-introduce user-enumeration routes like `/user/all` |
| 12  | **No Docker / deploy config edits** | Protect `Dockerfile`, `docker-compose.yml`, `vercel.json`, and `.github/workflows/**` until approved                |
| 13  | **No destructive seed edits**       | Block `deleteMany()` wipes in `prisma/seed.ts` and unauthenticated `/dev/seed` endpoints                            |

## 4. Three-Layer Enforcement

1. **Agent Pre-Tool Hook** (`.claude/settings.json` + `scripts/agent-guard.mjs`)
   Stops forbidden commands and protected-file edits before the agent executes them.
2. **Git Pre-Commit Hook** (`.githooks/pre-commit` + `scripts/check-guardrails.mjs --staged`)
   Checks staged files and added diff lines before a commit is created.
3. **GitHub Actions CI** (`.github/workflows/pr_quality_check.yml` + `scripts/check-guardrails.mjs`)
   Runs the exact same script on every pull request so `--no-verify` cannot bypass the checks.

## 5. How to Approve an Intentional Change

- **For agents**: Only perform a guarded action after the user explicitly approves it in the current conversation.
- **For local commits** (when a protected file edit is genuinely approved by a maintainer):
  `ALLOW_PROTECTED=1 git commit -m "..."`
- **For pull requests**: Maintain a clear explanation in the PR description and have a repository owner review the change.

## 6. Zero-Downtime Migrations (Expand-and-Contract)

- **Local dev**: `docker-compose.yml` watches `prisma/schema.prisma` and `prisma/migrations/`, and `target: development` runs `prisma migrate deploy` automatically on `npm run dev`.
- **Production**: Containers never mutate the schema on boot (read-only `prisma migrate status` warning only). Run `npm run db:migrate:deploy` explicitly after taking a backup.
- **Breaking schema changes** (renames, removals, type changes) must follow 3 steps across separate PRs:
  1. **Expand**: Add the new nullable column/table alongside the old one; dual-write in app code.
  2. **Migrate**: Backfill existing rows and switch reads to the new column.
  3. **Contract**: Drop the old column in a later PR once no running code references it.
- Destructive SQL (`DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, `ALTER COLUMN ... TYPE`) in new `prisma/migrations/**/*.sql` files is blocked by `scripts/check-guardrails.mjs` unless explicitly approved.
