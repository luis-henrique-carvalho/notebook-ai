# Antigravity Engineering Workflow

End-to-end workflow combining Matt Pocock's engineering skills, Antigravity subagents, quality skills (Vercel, SOLID, Ponytail, Web Guidelines), Alibaba Open Code Review (delegation mode), and GitHub PRs.

## 1. Antigravity Skill & Path Translation

Matt Pocock skills originate from Claude Code conventions. In Antigravity, apply these mappings automatically:

- `"Call the Skill tool with <name>"` → read `.agents/skills/<name>/SKILL.md` with `read_file` (falling back to `~/.gemini/config/skills/<name>/SKILL.md` or `~/.gemini/config/plugins/*/skills/<name>/SKILL.md` if not in the workspace).
- Interview rounds (`/grill-with-docs`, `/grilling`) → use `ask_question` for multi-choice decisions and concise text for open questions.
- Subagent delegation (`/implement-spec`, research, parallel tickets) → use `invoke_subagent` (`Workspace="inherit"` for read-only tasks, `Workspace="share"` or `"branch"` when editing files concurrently).
- **Tracker path override**: this repo stores specs and tickets under `.scratch/<feature-slug>/` (see `docs/agents/issue-tracker.md`), **not** `docs/specs/` or `docs/tickets/`. Always state the real `.scratch/` paths in subagent briefs so global agents (`backend-builder`, `frontend-builder`, `test-verifier`, `implementation-validator`) look in the right place.

## 2. Main Flow (`idea → ship`)

1. **Discover & Align (`/grill-with-docs`)**
   - Run `/grill-with-docs` to resolve requirements and update `GLOSSARY.md` and `docs/adr/` lazily (per `docs/agents/domain.md`).
   - Dispatch `codebase-researcher` (`invoke_subagent`) in read-only mode if you need dependency/blast-radius mapping before locking design decisions.
   - *(Optional detour)* Use `/handoff` + `/prototype` for design questions that need runnable code.
2. **Spec & Tickets (`/to-spec` → `/to-tickets`)**
   - Run `/to-spec` to write `.scratch/<feature-slug>/spec.md`.
   - Run `/to-tickets` to split the spec into tracer-bullet tickets under `.scratch/<feature-slug>/issues/<NN>-<slug>.md` with `Blocked by:` edges.
3. **Implement (`/implement` or `/implement-spec`)**
   - Work on a feature branch (e.g., `feat/<feature-slug>`), never directly on `master`.
   - Route implementation work to Antigravity subagents using context pointers (spec path, ticket path, `.agents/skills/tdd/SKILL.md`, `.agents/skills/codebase-design/SKILL.md`):
     - `backend-builder` (Drizzle `src/db/`, auth, Stripe, Inngest, API routes, server modules): enforce `.agents/skills/tdd/SKILL.md`, `.agents/skills/codebase-design/SKILL.md`, `~/.gemini/config/skills/solid/SKILL.md`, and `~/.gemini/config/plugins/ponytail/skills/ponytail/SKILL.md` (simplicity / YAGNI).
     - `frontend-builder` (Next.js App Router `src/app/`, components `src/components/`, hooks `src/hooks/`, Tailwind/shadcn): enforce `.agents/skills/vercel-react-best-practices/SKILL.md`, `.agents/skills/vercel-composition-patterns/SKILL.md`, `~/.gemini/config/skills/shadcn/SKILL.md`, and `~/.gemini/config/plugins/modern-web-guidance-plugin/skills/modern-web-guidance/SKILL.md`.
     - `test-verifier`: verify ticket acceptance criteria and run static/build checks.
   - **Test Pyramid** (follow `.agents/skills/tdd/SKILL.md` — test at seams, no horizontal slicing):
     - **Unit (`src/**/*.test.ts`, Vitest `node`)**: domain rules, Zod schemas, pure helpers.
     - **Integration (`src/**/*.test.ts` + `src/**/*.test.tsx`)**: Drizzle + ephemeral PostgreSQL (`docker-compose.test.yml` on port `5437`, `tmpfs` RAM) managed automatically by Vitest `globalSetup`/`teardown` via `src/test-utils/test-postgres-lifecycle.ts` and `createTestDb()` (`src/test-utils/postgres-db.ts`), Next.js Route Handlers at HTTP boundaries, and Client Components/hooks (`jsdom` + Testing Library). Note: `async` Server Components are covered in E2E, not Vitest. Use `crypto.randomUUID()` + targeted `WHERE` deletes in DB tests; start the persistent dev Postgres (`docker-compose.yml`, port `5436`) with `pnpm db:up`.
     - **E2E (`e2e/<feature>.spec.ts`, Playwright + `e2e/helpers/e2e-harness.ts`)**: spins up and tears down `docker-compose.test.yml` via `e2e/global-setup.ts` automatically; covers critical user journeys, auth, async RSCs, and desktop/mobile layout checks (`pnpm test:e2e` / `./.agents/scripts/verify.sh --e2e`).
   - During TDD/ticket loops, run `./.agents/scripts/verify.sh --quick` for fast feedback (Shadcn + TypeScript + ESLint + Vitest).
   - For independent tickets in parallel (`/implement-spec`), give each implementer subagent `Workspace="share"` (or `"branch"`) and merge changes back to the feature branch sequentially.
4. **Verify Checks & Quality Gates**
   - Run `./.agents/scripts/verify.sh` (runs `check_shadcn_usage.py`, TypeScript typecheck, `pnpm lint`, `pnpm test`, and `pnpm build`; add `--e2e` when UI/auth/route flows changed).
   - **Frontend/UI changes**: audit modified UI files with `.agents/skills/web-design-guidelines/SKILL.md` (and `~/.gemini/config/skills/impeccable/SKILL.md`, `~/.gemini/config/skills/ux-heuristics/SKILL.md`, or Chrome DevTools `a11y-debugging` when building or polishing new screens).
   - **Large logic / architecture changes**: run `~/.gemini/config/plugins/ponytail/skills/ponytail-review/SKILL.md` to strip speculative abstractions or over-engineering before code review.
   - **Guardrails (`.agents/hooks.json`)**: `pre-commit.sh` blocks committing/staging `.env`/keys/secrets, and `guard_protected_files.py` gates edits to config/scripts or destructive git commands.
5. **Code Review — Alibaba Open Code Review (Delegation Mode)**
   - **Required before opening or finalizing a PR.** Follow `.agents/skills/open-code-review-delegate/SKILL.md` using the Antigravity model subscription (no OCR API key required).
   - Preview and resolve rules:
     - Branch vs `master`: `ocr delegate preview --from master --format json`
     - Uncommitted workspace changes: `ocr delegate preview --format json`
     - Pass requirement context with `-B .scratch/<feature-slug>/spec.md` (when under 8000 chars; otherwise pass a concise `-b "..."` summary).
     - Fetch rules: `ocr delegate rule [--from master] --format json <paths...>`
   - Inspect diffs with `git --no-pager`, verify every previewed file is `reviewed` or `skipped` with a reason, and fix all `Critical` and `High` findings before committing/pushing. Re-run verification checks after fixes.
   - *(Optional secondary check)* You may also run `.agents/skills/code-review/SKILL.md` when you want a parallel Spec-vs-Standards audit alongside OCR.
6. **Pull Request (`/pr` + `gh`)**
   - Read `.agents/skills/pr/SKILL.md` to structure the PR body (concise summary, before/after check evidence, one-way/two-way door assessment, and blast radius).
   - Push the feature branch (`git push -u origin <branch>`) and open/update the PR with `gh pr create` (or `gh pr edit` / `gh pr ready`), linking the `.scratch/<feature-slug>/spec.md` summary if helpful.
7. **Closeout (`/retro`)**
   - Run `/retro` before clearing context to turn recurring friction into deterministic checks or `AGENTS.md` / `docs/agents/` updates.

## 3. Standalone Upkeep & Debugging

- **Hard bugs / regressions**: follow `.agents/skills/diagnosing-bugs/SKILL.md` (tight red feedback loop → isolate → fix → regression test).
- **Periodic architecture health**: run `/improve-codebase-architecture` (`.agents/skills/improve-codebase-architecture/SKILL.md`) periodically to surface deepening opportunities.
