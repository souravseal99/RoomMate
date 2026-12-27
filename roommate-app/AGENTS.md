# RoomMate Frontend Rules (`roommate-app`)

These rules supplement the root `AGENTS.md`. Full reference: `../docs/engineering/frontend-standards.md`.

## Hard UI & Styling Rules

- **Tailwind CSS only**: Use Tailwind utility classes for all styling. Do **not** create custom CSS files, write `<style>` blocks, or add custom CSS rules.
- **No `index.html` edits**: Do **not** modify `index.html` unless the task explicitly requires it.
- **Semantic theme tokens only**: Use RoomMate theme classes (`bg-background`, `bg-card`, `bg-surface`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `border-input`, `text-destructive`). Never hardcode raw hex codes (like `bg-[#FAF3E1]`).
- **Use `cn()` for class merging**: Import `cn` from `@/utils/utils`.
- **Keep `src/components/ui/` immutable**: Never modify upstream shadcn/ui primitives. Wrap or pass `className` from domain components instead.
- **No hand-rolled common UI**: Reuse shadcn/ui components (`Button`, `Input`, `Dialog`, `Sheet`, `Select`, `Tabs`, `Card`, `Skeleton`, `Badge`, `Avatar`, `Form`) instead of building custom replacements.

## Architecture Rules

- **Server state**: Use TanStack Query v5 hooks under `src/hooks/queries/` with domain query key factories.
- **Client state**: Keep workspace selection and UI state in React Context (`src/contexts/`).
- **Forms**: Use `react-hook-form` + `zodResolver` with schemas in `src/schemas/`. Surface server errors via `form.setError()`.
- **Multi-tab sync**: Publish typed events via `src/lib/eventBus.ts` after mutations when other tabs need to refresh.
- **Auth**: Keep access tokens in memory (`src/lib/TokenStore.ts`) and rely on the shared Axios client for silent 401 refresh and `X-Session-Id`.
- **Components**: Use named exports, type `children` as `Readonly<{ children: ReactNode }>`, keep pages lean by splitting cards, drawers, modals, skeletons, and empty states into `src/components/<domain>/`.
- **Mobile safety**: Main scrollable content must keep bottom clearance (`pb-24 md:pb-6`) for the mobile bottom nav bar.
- **API contract**: Check `../roommate-server/src/docs/openapi.yaml` (or `/docs` in dev) before wiring or updating API calls.
