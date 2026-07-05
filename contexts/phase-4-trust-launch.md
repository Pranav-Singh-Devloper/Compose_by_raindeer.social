# Phase 4 — Trust & Launch
**Objective:** make the trust claims provable and the repo publishable: strict CSP, public /security page linking to source, accessibility meter, data export + hard delete, preview drift tests in CI, secrets hygiene, and the marketing page. Exit bar: **an external reviewer can verify every key claim from the repo alone.**

**Prerequisites:** Phases 0–3 complete. Read `00-project-context.md` — this phase turns its invariants into public, checkable statements.
**Introduces env vars:** none (Plausible/Umami snippet id if used on marketing pages only).

---

## Tasks (in order)

### T1 — CSP + headers
In `next.config`, set for all routes: `Content-Security-Policy` with `default-src 'self'`; allow only what the app factually needs (audit and enumerate: fonts? inline styles from Tailwind runtime? `connect-src 'self' https://api.groq.com https://api.tavily.com` **only if** browser-direct calls are enabled). No third-party script origins on `/(product)/app/**` — the marketing group may append exactly one analytics origin (Plausible/Umami). Add `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal. Playwright test asserts: app pages load zero third-party scripts and CSP header matches a committed snapshot.

### T2 — Accessibility meter
In the editor, surface `styledRatio()` (built in phase 0): >30% styled → inline warning: *"Heavy Unicode styling — screen readers can't read these characters and LinkedIn search can't index them. Use sparingly."* Tooltip links to a short explainer section on /security. Non-blocking, dismissible per post.

### T3 — Data export + hard delete
- `GET /api/account/export` → JSON download of the user's rows (users, linkedinConnections **minus token blobs** — include only expiry/scopes metadata, posts, styleProfiles, auditLog).
- `DELETE /api/account` (type-DELETE-to-confirm UI): within one flow — cancel all QStash messages for the user's scheduled posts (best-effort, log failures), delete all rows (cascades from users), sign out. No soft delete, no retention. E2E test proves rows are gone.

### T4 — /security page (marketing group)
Plain-English sections, each linking to the exact file on GitHub (permalink to tagged release):
1. **Where your API keys live** → `lib/vault/` — browser only; the missing `api_keys` table (link the schema).
2. **The proxy** → `app/api/proxy/` — zero logging by construction, hardcoded upstreams, the ESLint console ban config.
3. **What we store** — drafts, schedules, style samples, encrypted LinkedIn token (crypto: `lib/crypto.ts`).
4. **What we can never see** — your Groq/Tavily keys, your generations (not persisted).
5. **Deletion & export** — semantics + endpoints.
6. **Unicode formatting honesty** — the accessibility trade-off (T2's link target).
7. **Threat model** — the table from the PRD §7.3, verbatim.
8. **Disclosure** — security contact email.
Keep claims falsifiable and specific; no marketing adjectives on this page.

### T5 — Preview drift test
Playwright job (`ci-weekly.yml`, cron schedule + manual dispatch): render the 5 phase-0 fixture posts through the preview at committed clamp constants and diff fold indices against committed snapshots → fail = "recalibrate constants" issue template. Move `lib/preview/constants.ts` values behind a tiny remote-config read (a JSON in the DB or Edge Config) with the file values as fallback, so recalibration is a config change, not a deploy.

### T6 — Open-source hygiene
- `README.md`: what/why (BYOK pitch), architecture diagram (from PRD §4), self-hosting quickstart, env table, "verify our claims" section pointing to T4 anchors.
- `LICENSE` (owner chooses MIT vs BSL — default MIT if unspecified), `CONTRIBUTING.md`, `SECURITY.md` (disclosure policy), `.env.example` complete.
- **Secrets scan:** run gitleaks across full git history; if any real secret ever landed, flag for history rewrite + rotation before publishing. Add gitleaks to CI.
- CI (`ci.yml`): lint, typecheck, unit, e2e (headless), gitleaks — required green.

### T7 — Marketing landing page
Design and animation per `01-design-system.md`: React Bits mapping (§6), signature logo-draw (§5), performance budget (§8) — the budget numbers are acceptance criteria for this task. `/(marketing)`: hero (positioning: *free forever because you bring your own key — here's the ~$0 cost math*), feature sections (formatting/preview, frameworks, research, scheduling), the trust section summarizing /security, **one static sponsor slot** (plain `<a><img></a>`, no script), footer (raindeer.social prelaunch note, GitHub, /security). Analytics snippet on marketing pages only. Lighthouse ≥90 across categories.

### T8 — Final security pass (evidence required per item)
- [ ] Grep audit: no `console.` under `app/api/proxy/**`; no key-pattern strings in any log output from a full e2e run.
- [ ] Sentry test event through the scrubber → headers/bodies absent.
- [ ] `.env` not in git history (gitleaks clean).
- [ ] All app API routes reject unauthenticated requests (scripted check across the route table).
- [ ] Dependabot enabled; `pnpm audit` no criticals.
- [ ] Master-key rotation procedure documented in `SECURITY.md` (decrypt-reencrypt migration script exists: `scripts/rotate-master-key.ts`).

## Guardrails
- No new product features. No pro tier, no managed keys, no multi-platform stubs.
- Nothing script-based in the sponsor slot, ever.
- Do not publish the repo yourself — prepare it; the owner flips the switch.

## Definition of Done
- [ ] A fresh reader, given only the public repo + /security page, can independently verify: keys aren't stored, proxies don't log, tokens are encrypted, deletion is hard. (Do this walkthrough yourself and attach it as `docs/verification-walkthrough.md`.)
- [ ] CSP snapshot test green; zero third-party requests recorded on app routes in the e2e HAR.
- [ ] Export downloads valid JSON; delete-account e2e leaves zero rows and cancelled QStash messages.
- [ ] Weekly drift workflow runs green on dispatch; constants load from remote config with file fallback.
- [ ] CI fully green including gitleaks; README quickstart verified on a fresh clone.
