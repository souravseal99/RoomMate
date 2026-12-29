# Frontend Engineering Standards (`roommate-app`)

Distilled standards for the RoomMate React application. Stack: React 19, TypeScript, Vite 7, Tailwind CSS v4, shadcn/ui, React Router v7, TanStack Query v5, React Hook Form + Zod, Axios.

## 1. Styling, Tailwind & HTML Rules

- **Tailwind CSS only**: Style strictly with Tailwind utility classes. Do **not** create custom CSS files, add `<style>` tags, or write ad-hoc CSS.
- **No `index.html` edits**: Do **not** change `roommate-app/index.html` unless the task explicitly requires it.
- **Semantic theme tokens only**: Never hardcode hex values (e.g., `bg-[#FAF3E1]`, `text-[#222222]`). Use semantic tokens mapped in `src/App.css`:
  - Surfaces & text: `bg-background`, `bg-card`, `bg-surface`, `bg-surface-container`, `text-foreground`, `text-muted-foreground`
  - Brand & actions: `bg-primary`, `text-primary`, `text-primary-foreground`, `bg-primary-container`, `bg-tertiary`
  - Borders & errors: `border-border`, `border-input`, `bg-destructive`, `text-destructive`
- **Multi-theme support**: Themes (`:root`, `.theme-ocean`, `.theme-forest`) switch via `ThemeContext` (`<html class="theme-*">`). Adding a theme only touches `src/App.css` tokens and `src/lib/themes.ts`.
- **Safe class merging**: Always merge dynamic classes with `cn()` from `@/utils/utils`.

## 2. shadcn/ui Component Policy

- **Freeze `src/components/ui/`**: Never directly modify upstream shadcn/ui files inside `src/components/ui/`.
- **Customize via composition**: Pass `className` props or wrap primitives inside `src/components/<domain>/`.
- **Reuse before building**: Use `Button`, `Input`, `Dialog`, `Sheet`, `Select`, `DropdownMenu`, `Tabs`, `Card`, `Skeleton`, `Badge`, `Avatar`, `Popover`, `Tooltip`, and `Form` from `@/components/ui/` instead of hand-rolling common UI.

## 3. Navigation & Layout Shell

- **Desktop (`md:` and up)**: Fixed left sidebar (`AppSidebar.tsx` composed from `components/app/sidebar/*`).
- **Mobile (`< md`)**: Sticky top `AppBar.tsx` + fixed bottom `MobileBottomNav.tsx`.
- **Bottom clearance**: Keep `pb-24 md:pb-6` on `<main>` inside `AuthenticatedLayout.tsx` so mobile content is never hidden behind the bottom bar.

## 4. State Management & Multi-Tab Sync

- **Server state**: Use TanStack Query v5 hooks inside `src/hooks/queries/` with domain query key factories (e.g., `householdKeys.all`, `householdKeys.members(id)`).
- **Client state**: Keep active selections and UI state in React Context (`src/contexts/`).
- **Cross-tab sync**: After mutations that affect shared workspace state, publish a typed event through `src/lib/eventBus.ts` (`BroadcastChannel`) so other tabs invalidate queries automatically.

## 5. Forms & Validation

- Define Zod schemas in `src/schemas/<domain>Schemas.ts` and infer input types with `z.infer`.
- Wire forms with `useForm` + `zodResolver` and shadcn `<Form>` components.
- Surface server validation/conflict errors on fields via `form.setError('fieldName', { message })`.

## 6. Auth & API Client

- Store access tokens strictly in memory (`src/lib/TokenStore.ts`).
- Attach `Authorization: Bearer <token>` and `X-Session-Id` via the shared Axios singleton in `src/api/`.
- Let Axios interceptors handle silent 401 refresh; do not duplicate refresh logic in components.

## 7. Component Structure & Conventions

- Use **named functional exports** (`export function HouseholdCard(...)`).
- Type children as `Readonly<{ children: ReactNode }>`.
- Reuse shared utilities like `getInitials()` and `cn()` from `@/utils/utils`.
- **Path alias imports**: Always prefer `@/*` (`./src/*`) over deep relative imports (`../../..`).
- Keep pages under `src/pages/` thin; split domain UI into cards, drawers/sheets, modals, skeletons, and empty states under `src/components/<domain>/`.
- Organize code in the existing folders: `api/`, `components/`, `contexts/`, `hooks/queries/`, `layouts/`, `lib/`, `pages/`, `router/`, `schemas/`, `types/`, `utils/`.
