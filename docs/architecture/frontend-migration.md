# Frontend migration: Feature-Sliced + Atomic Design

Goal: move `frontend-fitium` to the frontend rules (user's global CLAUDE.md, "Reglas de arquitectura, diseño y desarrollo frontend") **without changing technologies** (React 19, Vite, Tailwind v4, shadcn/radix, TanStack Query/Table, react-hook-form + zod, zustand, axios, Vitest). Behavior and visuals must not change. Visual system: `DESIGN.md` + `UI_RULES.md` ("Terminal verde").

## Target structure

```text
src/
├── app/                       # App.tsx router, providers, main entry glue (orchestrator-owned)
├── shared/
│   ├── ui/
│   │   ├── atoms/             # indivisible primitives; import NO other component
│   │   ├── molecules/         # 2-4 atoms; import only atoms
│   │   ├── organisms/         # reusable complex blocks (DataTable, dialogs, nav)
│   │   └── templates/         # layout skeletons (AppLayout, AuthLayout), no data/API
│   ├── hooks/                 # reusable UI hooks (no feature knowledge)
│   ├── utils/                 # pure helpers (cn, date, format, table, form)
│   ├── api/                   # axios client (http), query keys, ApiResponse types
│   └── test/                  # render helpers (later wave)
└── features/
    └── <feature>/             # auth, account, cash-register, products, inventory,
        ├── api/               #   categories, membership-plans, dashboard, ...
        ├── components/        # feature organisms/molecules (presentational)
        ├── hooks/             # queries, mutations, page orchestration
        ├── types/             # domain types / view models
        └── pages/             # route entry points
```

Dependency direction: `pages -> templates -> organisms -> molecules -> atoms`; `features/* -> shared/*`, never `shared -> features`, never feature A -> feature B internals (go through `features/<b>/index.ts` public exports if truly needed).

## Rules every task must follow

1. **No behavior or visual change.** Same DOM roles, labels, text, classes, routes. The full suite (`pnpm vitest run` / `npx vitest run`) must stay green; `npx tsc -b --noEmit` clean.
2. **Compatibility shims while migrating.** When you move a module, leave the old path as a one-line re-export (`export * from "@/features/categories/api/category.api";`) with a `// TODO(migration): remove shim after wave cleanup` comment. Do not update importers outside your task scope; shims keep them working. `App.tsx` and `main.tsx` are orchestrator-owned: never edit them.
3. **Components never call HTTP.** A page/component that imports from `@/api/*` or calls axios must get that through a hook in `features/<f>/hooks/` (`useXxxQuery`, `useCreateXxxMutation`...). Hooks own TanStack Query usage.
4. **200-line limit per component file.** Split big pages into feature organisms/molecules + hooks. Keep each new file < 200 lines.
5. **Naming:** English identifiers, descriptive (`isLoading`, `handleSaveButtonClick`, `onConfirm`, `useFetchCategories`); file names kebab-case like the repo. Spanish only in user-visible text. No `data`, `item`, `res`, `tmp`, `x`, `fn`, `cb` as names you introduce.
6. **Tests move with their code** (same folder, `*.test.tsx`). Do not weaken assertions; update import paths only.
7. **TDD:** a pure move needs no new test (the existing tests are the safety net; say so in the report). Any **new unit** you create (a new hook extracted from a page, a new component with logic) gets its test written first, run red (module missing / assertion failing), then green. Report the red and green output.
8. **Scope is explicit.** Touch only the files listed in your task (plus new files under your target folder and the shims at the old paths). If you need a change in a file outside scope (e.g. `shared/api/query-keys.ts`, a barrel, `App.tsx`), do not make it: write it in your report under "Requested changes".
9. **No lint autofix over the repo, no formatter `--write` over the repo, no backend, no network to the API.** LF line endings (the repo is LF; do not convert files to CRLF).

## Worktree protocol (agents that change code)

1. First command: `git log --oneline -3` (base must include `feat(diseño): identidad Terminal verde`).
2. Install deps in the worktree: `pnpm install --frozen-lockfile` (fallback `npm ci`); no junctions/symlinks to another node_modules.
3. Baseline: `npx vitest run` and `npx tsc -b --noEmit` before changing anything; record counts.
4. Work, then run both again. Commit on your branch with a clear message (Spanish is fine for messages) ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No merge, no push.
5. Report: branch name + commit hash, files moved/created, shims left, tests before/after, TDD evidence, requested changes outside scope, anything not done.

## Waves

Small tasks, max 4 agents at once, disjoint files. The orchestrator merges branches one by one and runs the full suite after each merge.

### Wave 1 (pilot)
- **W1-A shared foundation** — `src/lib/**` generic helpers (utils, date, format, table/*, form/*, use-document-title), `src/api/http.ts`, `src/api/query-keys.ts` → `src/shared/{utils,api,hooks}`; generic hooks (`use-restore-focus`, `use-reset-on-open`, `use-toast-mutation`, `use-safe-status-toggle`, `use-list-table`) → `src/shared/hooks`. Feature-specific libs (`lib/cash-register.ts`, `lib/inventory.ts`, `lib/product.ts`) stay for their feature waves.
- **W1-B categories** — pilot feature slice.
- **W1-C membership-plans** — second feature slice.

### Wave 2
- Shared UI atomic reorganization (`components/ui`, `components/values`, `components/form`, `components/dialogs`, `components/data-table`, state views) — one owner of the barrels.
- cash-register (split: open + status / close / history).
- products page split; inventory-movements.

### Wave 3
- auth + account (login, session, change password, store), dashboard and placeholder pages, layout → `shared/ui/templates`.
- Orchestrator: `App.tsx` → `src/app/`, routes import feature pages, remove all shims, final `code-reviewer` audit.

## Lessons from wave 1 (binding from wave 2 on)

- **Mock paths:** `vi.mock(path)` only intercepts that exact module. While shims exist, a feature module imported by *other* not-yet-migrated tests (which mock the OLD path) must be imported by the feature's own hooks **through the old shim path** (mark it `// TODO(migration): import from feature path when <tests> mock it`). Tests you move into the feature mock the feature path when the feature's hooks import the feature path. Check with `grep -rn "vi.mock(\"<old path>\"" src` before choosing.
- **Types live in `features/<f>/types/`**; the api module may re-export them so `export *` shims keep exposing them.
- **Pending cleanup backlog (orchestrator, final wave):** repoint `src/hooks/queries/queries.test.tsx`, `src/components/values-characterization.test.tsx`, products tests' mocks of `@/api/category.api` / `@/api/membership-plan.api`; then make `use-categories-query.ts` / `use-plans-query.ts` import their feature api path; move `src/columns/list-features.ts` (+ test) to `src/shared/utils/table/`; decouple `shared/api/http.ts` from `@/store/auth.store` (token provider) and `shared/api/query-keys.ts` from feature types; move `parseCashRegisterDate` / `parseInventoryMovementDate` equivalence assertions out of `shared/utils/date.test.ts`; decide the unused `Plans` placeholder; translate moved Spanish code comments to English.
