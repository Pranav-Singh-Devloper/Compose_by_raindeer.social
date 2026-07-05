# Phase 2 — Publish Now
**Objective:** one-click publish of the editor's post to the signed-in user's LinkedIn profile via the versioned Posts API, with correct Little Text Format escaping, optional auto first-comment, honest error surfaces, and idempotent status transitions.

**Prerequisites:** Phases 0–1 complete. Read `00-project-context.md` — invariants 4 and 9 apply throughout.
**Introduces env vars:** `LINKEDIN_API_VERSION`.

---

## Tasks (in order)

### T1 — Little Text Format escaping (`lib/linkedin/ltf.ts`)
LinkedIn's `commentary` field reserves control characters that must be backslash-escaped or they corrupt/mangle the post. Implement `escapeLtf(text: string): string`.

Baseline reserved set to escape: `\ | { } @ [ ] ( ) < > # * _ ~` — **verify against the current "Little Text Format" section of the LinkedIn Posts API docs while implementing** and encode the final set in ONE exported constant. Escape `\` first. `escapeLtf` must be applied **only at the API boundary** in T2 — never to editor content, previews, or the DB.

Exhaustive unit tests: every reserved char alone, all combined, already-escaped input (no double-escaping), URLs containing `()`, parenthetical sentences, Unicode-formatted text (styled chars untouched), emoji, empty string.

### T2 — LinkedIn client + publish service (`lib/linkedin/`)
- `client.ts`: thin fetch wrapper adding `Authorization: Bearer <decrypted token>`, `LinkedIn-Version: ${LINKEDIN_API_VERSION}`, `X-Restli-Protocol-Version: 2.0.0`. Token decrypted (context invariant 4) inside this module only, held only in call scope.
- `preflight.ts`: cheap authenticated call (`GET /v2/userinfo`) → `{ ok } | { ok: false, reason: 'expired' | 'revoked' | 'network' }`.
- `publish.ts`: `publishPost(userId, postId)`:
  1. Row-lock the post (`SELECT … FOR UPDATE` via transaction); require status `draft` or `publishing`(retry) — anything else: no-op return (idempotency).
  2. Set `publishing`. Pre-flight; on auth failure → `failed` + `failReason='auth'`.
  3. `POST https://api.linkedin.com/rest/posts` with body:
     ```json
     { "author": "urn:li:person:{sub}", "commentary": escapeLtf(bodyFormatted),
       "visibility": "PUBLIC", "distribution": { "feedDistribution": "MAIN_FEED",
       "targetEntities": [], "thirdPartyDistributionChannels": [] },
       "lifecycleState": "PUBLISHED", "isReshareDisabledByAuthor": false }
     ```
  4. Capture the created post URN from the response (`x-restli-id` header / body per docs) → `liPostUrn`, `publishedAt`, status `published`, `auditLog` row.
  5. If `firstComment` set: `POST /rest/socialActions/{encodeURIComponent(postUrn)}/comments` with `{ "actor": "urn:li:person:{sub}", "message": { "text": escapeLtf(firstComment) } }`. **Comment failure must NOT fail the post** — set `commentFailed=true` and continue.
  6. Map failures → `failReason` enum: `auth` (401/403), `linkedin_4xx`, `rate_limited` (429), `unknown`. Persist a short raw detail string for the UI.

### T3 — Publish-now API + UI
`POST /api/posts/:id/publish` (Zod, session, ownership check, per-user limit 10/min) → calls T2 → returns terminal status. Editor gains a **Publish** button → confirm dialog showing final preview + first-comment field → progress states → success state links to the live post (`https://www.linkedin.com/feed/update/{urn}`) → failure state shows the human message + expandable raw detail. `failReason='auth'` renders a **Reconnect LinkedIn** CTA (re-runs the Auth.js flow, preserves the draft). `commentFailed` shows a distinct notice with a copy-comment button (manual fallback).

### T4 — Posts list upgrades
Status badges for `published` (with LinkedIn link) and `failed` (with reason + one-click retry re-invoking T3). Empty/loading states.

## Guardrails
- No scheduling, no QStash, no cron, no emails — publish-now only.
- Never store decrypted tokens; never send `bodyRaw` to LinkedIn (always `bodyFormatted` through `escapeLtf`).
- Do not implement media/image upload; text-only in this phase.
- Surface LinkedIn 429s to the user verbatim (member posting limits are theirs, not ours).

## Definition of Done
- [ ] Publish ≥5 real posts to a test LinkedIn profile covering: plain text, Unicode-formatted, all-reserved-chars torture string, URL with parentheses, post + first comment. Attach LinkedIn screenshots — rendered posts show NO stray backslashes and no mangling.
- [ ] Simulated expired token (corrupt the stored token) → `failed:auth` → Reconnect CTA → re-auth → retry succeeds, draft intact.
- [ ] Double-submit test: fire `POST …/publish` twice concurrently → exactly one LinkedIn post exists.
- [ ] Comment-failure simulation (stub 403 on comments) → post still `published`, `commentFailed=true`, notice + copy button shown.
- [ ] LTF test suite green; `escapeLtf` reserved-set constant documented with a link to the doc section you verified against.
