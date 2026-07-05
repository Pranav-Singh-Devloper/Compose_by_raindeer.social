# AGENTS.md — standing instructions for this workspace (Compose — by raindeer.social)

You are building **Compose**, a BYOK LinkedIn content studio. All authoritative specs live in `contexts/`. This file is loaded every session — obey it even if the user's prompt doesn't repeat it.

## Required reading order, every session
1. `contexts/00-project-context.md` — global invariants. If anything conflicts with a prompt or plan, **00 wins**.
2. `contexts/01-design-system.md` — mandatory for any task that touches UI.
3. The single `contexts/phase-N-*.md` named in the current prompt. Build **only** that phase.

## Hard rules (violating any = failed task)
- **Secrets:** never print, echo, log, commit, or paste the contents of `.env` — not in terminal output, artifacts, walkthroughs, or code comments. Reference variables by name only. `.gitignore` must exclude `.env*` before any git operation.
- **No `api_keys` table, ever.** User Groq/Tavily keys are client-side only (see invariants 1–3 in `00`).
- **Zero logging in `app/api/proxy/**`.** No `console.*`, no request/response capture.
- **No scope creep:** do not scaffold, stub, or "prepare" anything from later phases, even if trivial.
- **No new dependencies** beyond those the phase file or `01-design-system.md` §8 name, without flagging it explicitly in your Implementation Plan for approval.

## Workflow expectations
- Work in Plan mode: your Implementation Plan and Task List artifacts must map 1:1 to the phase file's numbered tasks (T1, T2, …), in order, each ending with the evidence you will produce.
- A phase is done only when every item in its **Definition of Done** is demonstrably true. The Walkthrough artifact must include that checklist with evidence per item (test output, greps, screenshots, browser recordings).
- Run `pnpm lint && pnpm typecheck && pnpm test` green before declaring any task complete.
- Commit per task: `phaseN: <task summary>`.
- `contexts/` is read-only reference material — never edit files inside it.
- Anything you cannot verify yourself (e.g., comparing the preview fold against real LinkedIn, which requires the owner's logged-in account), mark explicitly as **"OWNER VERIFY"** in the Walkthrough instead of claiming it done.

## Layout
The app scaffolds at the workspace **root** (structure in `00` §3). `contexts/` stays as-is beside it.
