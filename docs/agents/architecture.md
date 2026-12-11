# Next.js 16 Feature Architecture & Boundaries

Vertical feature-slice architecture with Next.js 16 App Router, RSC, Data Access Layer (DAL), Server Actions, and Drizzle ORM.

## 1. Folder Structure (`src/`)

- **`src/app/`**: thin routing layer using Route Groups (`(marketing)`, `(auth)`, `(app)`), `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, and `api/` (webhooks/external callbacks only: `auth`, `stripe`, `inngest`, `emails`).
- **`src/proxy.ts`**: *(Next.js 16 replacement for `middleware.ts`)* lightweight optimistic cookie redirect only — never the sole authorization check.
- **`src/features/<feature>/`**: vertical business modules:
  - `<feature>.schemas.ts`: Zod schemas and shared DTO types (client/server).
  - `views/`: Server Components (`async`) for real route pages (`<features>-list-view.tsx`, `<feature>-detail-view.tsx`; add `create`/`edit` views only when dedicated `/new` or `/edit` routes exist, otherwise reuse a dialog/form in `components/`). Wrap slow sub-trees in `<Suspense>`.
  - `components/`: Client Components (`"use client"`) only for interactive leaves, composed with `@/components/ui/*` (`shadcn`).
  - `hooks/`: *(optional)* client-only hooks reusable within the feature (prefer `useActionState`/`useTransition` directly for simple Server Action mutations).
  - `server/`: all server logic for the feature:
    - `<feature>.actions.ts`: `"use server"` adapter — checks session, validates input with Zod, delegates to `<feature>.server.ts`, and triggers `revalidatePath` / `updateTag` / `redirect`. (Do **not** add `import "server-only"` here so Client Components can import actions.)
    - `<feature>-queries.server.ts`: DAL for RSC reads — `import "server-only"`, checks authorization inside each query, wraps shared reads in `React.cache()`, and returns minimal safe DTOs.
    - `<feature>.server.ts`: deep domain module — `import "server-only"`, business rules and Drizzle transactions without `next/headers`/`next/cache` coupling so Vitest can test it directly.
    - `<feature>.server.test.ts`: integration tests against `postgres-test` (`createTestDb()`).
- **`src/db/`**, **`src/lib/`**, **`src/components/{ui,shared}/`**, **`src/hooks/`**: shared Drizzle schema/client, cross-cutting SDK helpers, UI primitives, and global hooks.

## 2. Boundary Rules

1. **Client/UI isolation (enforced by ESLint)**: `components/` and `hooks/` may import `<feature>.schemas.ts` and `<feature>.actions.ts`, and must **never** import `*.server*`, `@/db`, `drizzle-orm`, or `postgres`.
2. **DAL authorization**: every query in `*-queries.server.ts` and every action in `*.actions.ts` enforces session/role checks on the server.
3. **Ephemeral Postgres for tests**: `docker-compose.yml` runs dev Postgres (`5436`); `docker-compose.test.yml` runs ephemeral RAM `tmpfs` Postgres (`5437`), started and torn down automatically by Vitest and Playwright (`e2e/<feature>.spec.ts`).
