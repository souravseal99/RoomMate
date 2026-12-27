# Low-Level Design (LLD) Playbook

Use this short playbook before writing any feature, bug fix, or refactor in RoomMate. The goal is simple: readable, maintainable code that follows industry-standard principles regardless of who (or which AI agent) writes it.

## 1. Before You Write Code (5-Point Check)

1. **Scope**: List the exact files you will create or modify. Leave unrelated files alone.
2. **Reuse (DRY)**: Search existing `utils/`, `hooks/`, `components/ui/`, `common/`, and `*.repo.ts` before writing new helpers or components.
3. **Contracts**: Define input/output shapes first (DTOs, TypeScript types, Zod schemas, or `express-validator` rules) and list expected error cases.
4. **Layering**: Decide where each piece lives (backend: `Routes -> Controller -> Service -> Repo`; frontend: `Page -> Domain Component -> Query Hook -> API`).
5. **Edge Cases & Tests**: Cover auth, cross-household access, empty/loading/error UI states, and write focused unit tests.

## 2. Core Design Principles

| Principle                         | What It Means in RoomMate                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SRP (Single Responsibility)**   | One class, module, or component does one job well. Keep pages as assemblers; move cards, modals, and logic out.                                                                       |
| **DRY (Don't Repeat Yourself)**   | Do not copy-paste validation, formatting, balance math, or Prisma queries. Extract shared helpers only when logic is truly reused.                                                    |
| **OOP & Encapsulation**           | Group related domain operations in focused classes (`ExpenseService`, `ExpenseRepo`) or cohesive modules. Hide internal query/storage details behind clean method names.              |
| **OCP (Open/Closed)**             | Extend UI primitives with `className` props or wrappers instead of editing `src/components/ui/`. Add new themes via CSS tokens + theme config instead of branching inside components. |
| **DIP (Dependency Inversion)**    | Services depend on repository contracts and pure DTOs, not Express `Request`/`Response`. Components depend on query hooks, not raw Axios calls.                                       |
| **Fail Fast & Explicit Errors**   | Validate at the boundary (Zod / `express-validator`), check permissions early, and return `ApiResponse.error` or throw `ApiError` with clear `StatusCodes`.                           |
| **Keep It Simple (KISS / YAGNI)** | Write the smallest clean design that solves the current requirement. Avoid speculative abstractions or deep inheritance trees.                                                        |

## 3. Identifier Naming Standards

Names must tell the reader what something is or does without opening its definition.

| Kind                             | Convention                            | Good Example                                                                          | Bad Example                  |
| -------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------- |
| Variables & functions            | `camelCase`, verb-first for functions | `calculateMemberBalance`, `activeHouseholdId`                                         | `calc`, `data2`, `temp`      |
| Booleans                         | `is`, `has`, `can`, `should` prefix   | `isAdmin`, `hasPendingInvites`, `canDelete`                                           | `admin`, `flag`, `check`     |
| Classes, Types, React components | `PascalCase`                          | `ExpenseService`, `HouseholdCard`, `CreateExpenseDto`                                 | `expenseService`, `card1`    |
| Constants                        | `UPPER_SNAKE_CASE`                    | `MAX_HOUSEHOLD_NAME_LENGTH`                                                           | `maxLen`                     |
| React hooks                      | `use` + `camelCase`                   | `useHouseholdsQuery`, `useHouseholdEventSync`                                         | `getHouseholdsHook`          |
| Zod schemas                      | `camelCase` + `Schema`                | `createHouseholdSchema`                                                               | `householdCheck`             |
| API modules                      | `camelCase` + `Api.ts`                | `expenseApi.ts`                                                                       | `expenses.ts`                |
| Backend files                    | `<domain>.<layer>.ts`                 | `expense.routes.ts`, `expense.controller.ts`, `expense.service.ts`, `expense.repo.ts` | `expenseHandler.ts`          |
| DTOs                             | `PascalCase` + `Dto.ts`               | `HouseholdDto.ts`, `UserDto.ts`                                                       | `types.ts` (for shared DTOs) |
| Folders                          | `kebab-case`                          | `shopping-cart/`, `household-members/`                                                | `ShoppingCart/`              |

> **Naming split:** Frontend modules use `camelCase` (`householdApi.ts`, `householdSchemas.ts`, `useHouseholdQueries.ts`) while backend modules use dot notation (`household.service.ts`, `household.types.ts`). Keep each workspace consistent with its own pattern.

## 3.1 Frontend Architecture Rules (Merged from Frontend Guidelines)

- **Component exports & props**: Use named functional exports (`export function HouseholdCard(...)`) and type children as `Readonly<{ children: ReactNode }>`.
- **Singletons vs helpers**: Keep app singletons in `src/lib/` (`TokenStore.ts`, `eventBus.ts`, `queryClient.ts`, `themes.ts`) and pure helpers in `src/utils/` (`cn()`, `getInitials()`).
- **State & real-time sync**: Use TanStack Query v5 hooks (`src/hooks/queries/`) with domain key factories (`householdKeys`), React Context for client workspace selection, and publish typed events via `src/lib/eventBus.ts` (`BroadcastChannel`) after shared mutations.
- **Forms & server errors**: Define Zod schemas in `src/schemas/<domain>Schemas.ts` (`z.infer`), wire with `useForm` + `zodResolver` + shadcn `<Form>`, and map API errors with `form.setError('field', { message })`.
- **Auth & layout shell**: Keep access tokens strictly in memory (`TokenStore.ts`), let the Axios interceptor handle silent `401` refresh + `X-Session-Id`, and preserve `pb-24 md:pb-6` mobile bottom-bar clearance in `AuthenticatedLayout.tsx`.
- **UI decomposition**: Keep pages thin; split domain UI into Bento cards, drawers/sheets, modals, skeletons, and empty states under `src/components/<domain>/`. Never edit `src/components/ui/`.

## 4. Good vs Bad Examples

### Backend: Keep Controllers Thin & Pure Services

**Bad** (Prisma in controller, mixed concerns, magic status code):

```ts
export async function createExpense(req: Request, res: Response) {
  const { householdId, amount, paidById } = req.body;
  if (amount <= 0) return res.status(400).json({ msg: 'bad' });
  const expense = await prisma.expense.create({
    data: { householdId, amount, paidById },
  });
  return res.status(201).json(expense);
}
```

**Good** (Layered, authenticated `userId`, explicit `StatusCodes` and `ApiResponse`):

```ts
// expense.controller.ts
export class ExpenseController {
  static async create(req: Request, res: Response) {
    const { userId } = getUserFromRequestBody(req);
    const { householdId, amount, description } = req.body;
    const { status, message, data } = await ExpenseService.create(
      userId,
      householdId,
      amount,
      description
    );
    return res.status(status).json({ message, data });
  }
}
```

### Frontend: Semantic Tokens & Existing Primitives

**Bad** (Raw hex colors, hand-rolled button, duplicated class logic):

```tsx
<button className="bg-[#a43e00] text-[#ffffff] px-4 py-2 rounded">Save</button>
```

**Good** (shadcn/ui primitive, Tailwind semantic theme tokens, `cn()` helper):

```tsx
<Button className={cn('w-full bg-primary text-primary-foreground', className)}>Save</Button>
```

## 5. Self-Review Checklist Before Opening a PR

- [ ] Does every new class/function/component have a single clear responsibility?
- [ ] Did I reuse existing helpers, hooks, and UI primitives instead of duplicating code?
- [ ] Are all identifier names clear, consistent, and free of vague names (`data`, `temp`, `helper2`)?
- [ ] Are backend changes strictly separated into Route, Controller, Service, and Repository?
- [ ] Are frontend styles written strictly with Tailwind semantic tokens (no custom CSS, no raw hex, no `index.html` edit)?
- [ ] Are error cases, edge cases, and household authorization handled explicitly?
- [ ] Did `pnpm run lint`, `pnpm run format:check`, `pnpm run type-check`, and `pnpm test` pass?
