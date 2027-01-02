# Testing Playbook

Use this short playbook whenever writing, fixing, or reviewing tests in RoomMate. Keep tests fast, deterministic, strongly typed, and focused on real behavior.

## 1. Before You Write Tests (5-Point Check)

1. **Right layer**: Unit test business logic in `*.service.ts` and pure helpers; mock repositories/external I/O. Avoid hitting a live DB or Redis in unit tests.
2. **File location**: Mirror source paths inside `roommate-server/src/__tests__/<domain>/<file>.test.ts` (enforced by `scripts/check-guardrails.mjs`; exceptions: `integration/`, `routes/`, `helpers/`). Split files over **~350 lines** by concern (`<module>.<concern>.test.ts`) and keep shared builders in `factories.ts`.
3. **AAA pattern**: Structure every test clearly as **Arrange -> Act -> Assert**.
4. **Behavior over implementation**: Assert returned `ApiResponse` status/message/data or thrown `ApiError`, not private helper call counts unless the call is a security/transaction contract.
5. **Deterministic inputs**: Freeze time (`vi.useFakeTimers()`) or use fixed ISO timestamps when testing expiration, lockouts, or rollovers.

## 2. Core Testing Rules

| Rule                           | What It Means in RoomMate                                                                                                                                                             |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Typed Mock Factories**       | Use shared typed builders (e.g. `makeUser(overrides)`, `makeHousehold(overrides)`, `makeSession(overrides)`) instead of incomplete inline objects or `as any`.                        |
| **Multi-Tenant Security**      | Every household endpoint/service test should cover: unauthenticated (`401`), non-member (`403`), wrong role (`403` for member on admin action), and authorized (`200`/`201`).         |
| **Cross-User Ownership**       | Verify User A cannot read, update, or delete User B's personal data (preferences, notifications, expenses) — expect `403`/`404`. Derive identity strictly from JWT, never `req.body`. |
| **Idempotency (Safe Retries)** | Call state-changing actions twice (double-click, retry) and assert no duplicate rows, double charges, or corrupted state (e.g. `429` nudge cooldown, merged cart items).              |
| **Atomic Transactions**        | Multi-step DB writes (OAuth signup, cart checkout, settlements) must use `prisma.$transaction` so partial failures roll back cleanly.                                                 |
| **Fail-Closed & Error Paths**  | Test missing/invalid input (`400`), not found (`404`), conflicts (`409`), rate limit/lockout (`429`), and sanitized `500` errors (no raw Prisma/stack leaks).                         |
| **Edge Cases**                 | Empty arrays, duplicate names, expired invite codes, legacy JSON shapes, whitespace-only strings, and CSV formula injection (`=`, `+`, `-`, `@`).                                     |
| **Isolation**                  | Call `vi.clearAllMocks()` in `beforeEach` so tests never leak state across cases.                                                                                                     |
| **Strict Types in Tests**      | Keep mocks aligned with current Prisma schema types so `tsc --noEmit -p tsconfig.json` stays green in VS Code as well as CI.                                                          |

## 3. Naming Standards

| Kind                | Convention                                   | Good Example                                    | Bad Example              |
| :------------------ | :------------------------------------------- | :---------------------------------------------- | :----------------------- |
| `describe` block    | `<ClassOrModule>.<method>` or feature name   | `describe('HouseholdService.join', ...)`        | `describe('tests', ...)` |
| `it` / `test` block | `should <expected outcome> when <condition>` | `should return 403 when caller is not an admin` | `works`, `test 1`        |
| Mock factories      | `make<Entity>(overrides?)`                   | `makeHousehold({ settings: {} })`               | `const h: any = {}`      |

## 4. Good vs Bad Examples

**Bad** (incomplete mock, `as any`, vague test name):

```ts
it('works', async () => {
  vi.mocked(UserRepo.getUserById).mockResolvedValue({ userId: 'u1' } as any);
  const res = await HouseholdService.create('u1', 'Home');
  expect(res.status).toBe(201);
});
```

**Good** (typed factory, clear AAA structure, specific assertion):

```ts
it('should return 403 when non-admin tries to rotate invite code', async () => {
  // Arrange
  vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(
    makeMembership({ role: Role.MEMBER })
  );

  // Act
  const result = await HouseholdService.rotateInviteCode('hh-1', 'user-1');

  // Assert
  expect(result.status).toBe(StatusCodes.FORBIDDEN);
  expect(HouseholdRepository.rotateInviteCode).not.toHaveBeenCalled();
});
```

## 5. Verification Checklist

- [ ] New/refactored behavior has happy path, auth/role path, and key error/edge cases.
- [ ] Zero new `as any` casts in test mocks (use typed `make*` helpers).
- [ ] `pnpm test` passes with zero flaky timeouts.
- [ ] `pnpm run type-check` passes (and changed test files have zero errors under `roommate-server/tsconfig.json`).

## 6. Playwright E2E Testing (`roommate-app/e2e/`)

Organize Playwright specs **by feature** under `e2e/specs/<feature>/`, Page Objects under `e2e/pages/`, and API seeders under `e2e/fixtures/api/<feature>.api.ts`. Keep **`@core` and `@regression` as tags** (not folders) so PR CI runs `playwright test --grep @core` and nightly CI runs the full suite.

```text
e2e/
├── fixtures/api/<feature>.api.ts   # Feature-scoped API seeders (avoid a single god-file)
├── pages/<Feature>Page.ts          # Reusable Page Objects
└── specs/<feature>/*.spec.ts       # Tagged with @core or @regression
```

**Write this 4-step spec before coding any E2E test:**

```text
Scenario: <Short behavior title>
- Setup:  <Fast API seeding for users/household/data>
- Action: <Real UI interaction on screen>
- Expect: <Positive outcome + negative "must NOT happen" check>
- Edge:   <Limit / error / duplicate / cooldown check>
```

| Do                                                            | Avoid                                                             |
| :------------------------------------------------------------ | :---------------------------------------------------------------- |
| Role/text locators (`getByRole('button', { name: 'Nudge' })`) | Fragile CSS/XPath selectors (`.card > div:nth-child(3) > button`) |
| Auto-waiting `await expect(el).toBeVisible()`                 | Hardcoded sleeps (`waitForTimeout(3000)`)                         |
| Fresh users + isolated `BrowserContext` per user              | Shared state or hardcoded emails across tests                     |
| Seed fast via API; test the **target flow via real UI**       | Calling an API shortcut instead of clicking the actual UI button  |
| Positive + negative + edge assertions                         | Only asserting visibility without checking the resulting behavior |
