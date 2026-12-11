<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Agent skills

### Issue tracker

Issues and specs are tracked as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.

### Architecture & boundaries

Vertical features under `src/features/<feature>/` (Next.js 16 App Router, RSC + DAL + Server Actions + Drizzle). See `docs/agents/architecture.md`.

### Antigravity workflow & subagents

Main flow (`/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` or `/implement-spec` → Alibaba OCR review → `/pr` → `/retro`) and subagent routing (`codebase-researcher`, `backend-builder`, `frontend-builder`, `test-verifier`). See `docs/agents/workflow.md`.

When any skill instructs `"Call the Skill tool with <name>"`, read `.agents/skills/<name>/SKILL.md` with `read_file`; use `ask_question` for interviews and `invoke_subagent` for subagents. Always pass `.scratch/` paths explicitly to subagents (overriding `docs/specs/` or `docs/tickets/`).

### Verification & code review

Run `./.agents/scripts/verify.sh` (`--quick` during TDD; full Shadcn + `tsc` + `lint` + tests + `build` before review). Protected config/scripts and sensitive commits are guarded via `.agents/hooks.json`. Before opening or finalizing a PR, run code review via Alibaba OCR delegation mode (`open-code-review-delegate`, no OCR API key needed) and fix `Critical`/`High` findings.
