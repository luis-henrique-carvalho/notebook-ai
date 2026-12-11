# Antigravity Engineering Workflow

End-to-end workflow combining Matt Pocock's engineering skills, Antigravity subagents, quality skills (Vercel, SOLID, Ponytail, Web Guidelines), Alibaba Open Code Review (delegation mode), and GitHub PRs.

## 1. Antigravity Skill & Path Translation

Matt Pocock skills originate from Claude Code conventions. In Antigravity, apply these mappings automatically:

- `"Call the Skill tool with <name>"` → read `.agents/skills/<name>/SKILL.md` with `read_file` (falling back to `~/.gemini/config/skills/<name>/SKILL.md` or `~/.gemini/config/plugins/*/skills/<name>/SKILL.md` if not in the workspace).
- Interview rounds (`/grill-with-docs`, `/grilling`, or open requirements) → try `ask_question`; if `ask_question` fails (e.g., global hook/permission conflict), **ask the questions in plain text and wait for the user's reply** — never invent or assume product/UI/scope choices.
- Subagent delegation (`codebase-researcher`, `backend-builder`, `frontend-builder`, `test-verifier`) → use `invoke_subagent` (`Workspace="inherit"` for read-only tasks, `Workspace="share"` or `"branch"` when editing files concurrently).
- **Tracker path override**: this repo stores specs and tickets under `.scratch/<feature-slug>/` (see `docs/agents/issue-tracker.md`), **not** `docs/specs/` or `docs/tickets/`. Always state the real `.scratch/` paths in subagent briefs so global agents look in the right place.

## 2. Entry Modes (Always Enforced)

- **Mode A — Full Flow (`/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` or `/implement-spec`)**: default for multi-session or complex features.
- **Mode B — Direct Feature Request (user asks in plain text without `/` commands)**:
  1. Do **not** implement a full multi-layer feature solo in the main agent.
  2. First dispatch `codebase-researcher` (`invoke_subagent`) to inspect affected files, and ask any open product/UX/scope questions (proposing `/grill-with-docs` → `.scratch/<feature-slug>/` if the scope spans multiple screens/flows). Wait for confirmation before editing.
  3. Follow Steps 3–7 below (feature branch, mandatory subagent delegation, `./.agents/scripts/verify.sh`, commit, Alibaba OCR, `/pr`, `/retro`).

## 3. Main Flow (`idea → ship`)

1. **Discover & Align (`/grill-with-docs`)**
   - Run `/grill-with-docs` to resolve requirements and update `GLOSSARY.md` and `docs/adr/` lazily (per `docs/agents/domain.md`).
   - Dispatch `codebase-researcher` (`invoke_subagent`) in read-only mode to map dependencies and blast radius before locking design decisions.
   - *(Optional detour)* Use `/handoff` + `/prototype` for design questions that need runnable code.
2. **Spec & Tickets (`/to-spec` → `/to-tickets`)**
   - Run `/to-spec` to write `.scratch/<feature-slug>/spec.md`.
   - Run `/to-tickets` to split the spec into tracer-bullet tickets under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` with `Blocked by:` edges.
3. **Implement (`/implement` or `/implement-spec` or Direct Mode Step 2)**
   - **Isolated worktree per feature** (keeps the root checkout clean on `master`):
     - Create `.worktrees/<feature-slug>` on branch `feat/<feature-slug>`: `git worktree add .worktrees/<feature-slug> -b feat/<feature-slug>` (if already on `feat/<feature-slug>` in an active branch, work there instead of duplicating).
     - Copy `.env` (`cp .env .worktrees/<feature-slug>/.env`) and install linked deps inside the worktree (`pnpm --dir .worktrees/<feature-slug> install --frozen-lockfile --prefer-offline`).
     - Run all edits, checks, and commits inside `.worktrees/<feature-slug>`.
   - **Delegate by layer** via `invoke_subagent` (pointing subagents to `.worktrees/<feature-slug>`, `.scratch/` spec/ticket paths or task brief, `docs/agents/architecture.md`, and mandatory `read_file` skill paths):
     - `backend-builder` (Drizzle `src/db/`, `src/features/*/server/`, auth, Stripe, Inngest, API routes): must read `.agents/skills/tdd/SKILL.md`, `.agents/skills/codebase-design/SKILL.md`, `~/.gemini/config/skills/solid/SKILL.md`, and `~/.gemini/config/plugins/ponytail/skills/ponytail/SKILL.md`.
     - `frontend-builder` (`src/app/`, `src/features/*/{views,components,hooks}/`, Tailwind/shadcn): must read `.agents/skills/vercel-react-best-practices/SKILL.md`, `.agents/skills/vercel-composition-patterns/SKILL.md`, `.agents/skills/web-design-guidelines/SKILL.md`, `~/.gemini/config/skills/shadcn/SKILL.md`, and `~/.gemini/config/plugins/modern-web-guidance-plugin/skills/modern-web-guidance/SKILL.md`.
     - `test-verifier`: verify ticket acceptance criteria and run verification scripts inside the feature worktree.
   - **Test Pyramid** (follow `.agents/skills/tdd/SKILL.md` — test at seams, no horizontal slicing):
     - **Unit (`src/**/*.test.ts`, Vitest `node`)**: domain rules, Zod schemas, pure helpers.
     - **Integration (`src/**/*.test.ts` + `src/**/*.test.tsx`)**: Drizzle + ephemeral PostgreSQL (`docker-compose.test.yml` on port `5437`, `tmpfs` RAM) managed automatically by Vitest `globalSetup`/`teardown` via `src/test-utils/test-postgres-lifecycle.ts` and `createTestDb()` (`src/test-utils/postgres-db.ts`), Next.js Route Handlers at HTTP boundaries, and Client Components/hooks (`jsdom` + Testing Library). Note: `async` Server Components are covered in E2E, not Vitest. Use `crypto.randomUUID()` + targeted `WHERE` deletes in DB tests; start the persistent dev Postgres (`docker-compose.yml`, port `5436`) with `pnpm db:up`. Run DB/E2E test suites one worktree at a time since `postgres-test` binds port `5437`.
     - **E2E (`e2e/<feature>.spec.ts`, Playwright + `e2e/helpers/e2e-harness.ts`)**: spins up and tears down `docker-compose.test.yml` via `e2e/global-setup.ts` automatically; covers critical user journeys, auth, async RSCs, and desktop/mobile layout checks (`pnpm test:e2e` / `./.agents/scripts/verify.sh --e2e`).
   - During TDD/ticket loops, run `./.agents/scripts/verify.sh --quick` inside `.worktrees/<feature-slug>` for fast feedback (Shadcn + TypeScript + ESLint + Vitest).
   - For independent tickets in parallel (`/implement-spec` or parallel backend/frontend slices), give concurrent writers `Workspace="share"` (or `"branch"`) and integrate changes cleanly onto `feat/<feature-slug>`.
4. **Verify Checks & Quality Gates**
   - Run `./.agents/scripts/verify.sh` inside `.worktrees/<feature-slug>` (or `./.agents/scripts/verify.sh --e2e` whenever UI, auth, or routes changed).
   - **Frontend/UI changes**: audit modified UI files with `.agents/skills/web-design-guidelines/SKILL.md` (and `~/.gemini/config/skills/impeccable/SKILL.md`, `~/.gemini/config/skills/ux-heuristics/SKILL.md`, or Chrome DevTools `a11y-debugging` when building or polishing new screens).
   - **Large logic / architecture changes**: run `~/.gemini/config/plugins/ponytail/skills/ponytail-review/SKILL.md` to strip speculative abstractions or over-engineering before code review.
   - **Guardrails (`.agents/hooks.json`)**: `pre-commit.sh` blocks committing/staging `.env`/keys/secrets, and `guard_protected_files.py` gates edits to config/scripts or destructive git commands.
5. **Commit & Code Review — Alibaba Open Code Review (Delegation Mode)**
   - **Commit first on `feat/<feature-slug>`** inside `.worktrees/<feature-slug>` (never on `master`) so `ocr delegate preview --from master` inspects the branch diff cleanly.
   - Follow `.agents/skills/open-code-review-delegate/SKILL.md` using the Antigravity model subscription (no OCR API key required):
     - Branch vs `master`: `ocr delegate preview --from master --repo .worktrees/<feature-slug> --format json` (or from inside the worktree)
     - Uncommitted hotfix check: `ocr delegate preview --format json`
     - Pass requirement context with `-B .scratch/<feature-slug>/spec.md` (when under 8000 chars; otherwise pass a concise `-b "..."` summary).
     - Fetch rules: `ocr delegate rule --from master --format json <paths...>`
   - Inspect diffs with `git --no-pager`, verify every previewed file is `reviewed` or `skipped` with a reason, fix all `Critical` and `High` findings, re-run `./.agents/scripts/verify.sh` (`--e2e` if applicable), and commit the fixes.
   - *(Optional secondary check)* Run `.agents/skills/code-review/SKILL.md` when you want a parallel Spec-vs-Standards audit alongside OCR.
6. **Pull Request (`/pr` + `gh`) & Worktree Cleanup**
   - Read `.agents/skills/pr/SKILL.md` to structure the PR body (concise summary, before/after check evidence, one-way/two-way door assessment, and blast radius).
   - Push the feature branch (`git push -u origin feat/<feature-slug>`) and open/update the PR with `gh pr create` (or `gh pr edit` / `gh pr ready`), linking `.scratch/<feature-slug>/spec.md` if present.
   - After the PR is merged (or when finished with the worktree), remove it cleanly from the repo root: `git worktree remove .worktrees/<feature-slug>`.
7. **Closeout (`/retro`)**
   - Run `/retro` before clearing context to turn recurring friction into deterministic checks or `AGENTS.md` / `docs/agents/` updates.

## 4. Standalone Upkeep & Debugging

- **Hard bugs / regressions**: follow `.agents/skills/diagnosing-bugs/SKILL.md` (tight red feedback loop → isolate → fix → regression test).
- **Periodic architecture health**: run `/improve-codebase-architecture` (`.agents/skills/improve-codebase-architecture/SKILL.md`) periodically to surface deepening opportunities.
