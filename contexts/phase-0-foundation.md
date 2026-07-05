# Phase 0 — Foundation
**Objective:** a deployed app where a user signs in with LinkedIn, writes a post in the editor, applies Unicode formatting, sees an accurate desktop/mobile preview with "…see more" truncation, and drafts autosave to Postgres.

**Prerequisites:** none (first phase). Read `00-project-context.md` first, and `01-design-system.md` for tokens, fonts, MotionSafe, and preview themes.
**Introduces env vars:** `DATABASE_URL`, `AUTH_SECRET`, `AUTH_LINKEDIN_ID`, `AUTH_LINKEDIN_SECRET`, `MASTER_ENCRYPTION_KEY`, `APP_URL`.

---

## Tasks (in order)

### T1 — Scaffold
Next.js App Router + TypeScript strict + Tailwind + ESLint + Vitest + Playwright. Set up the repo layout from context §3 (empty stubs fine). Add `.env.example`. Add the ESLint override that bans `console.*` inside `app/api/proxy/**` now (directory can be empty — the rule ships before the code it guards).

### T2 — Database
`lib/db/schema.ts` in Drizzle, migration committed:

```ts
users(id uuid pk default random, liSub text unique notNull, name text, avatarUrl text,
      email text, tz text notNull default 'UTC', createdAt timestamptz default now)
linkedinConnections(userId uuid pk references users onDelete cascade,
      personUrn text notNull, accessTokenEnc bytea notNull, refreshTokenEnc bytea,
      tokenExpiresAt timestamptz notNull, scopes text[] notNull, updatedAt timestamptz)
posts(id uuid pk, userId uuid fk cascade, bodyRaw text notNull default '',
      bodyFormatted text notNull default '', firstComment text, framework text,
      status text notNull default 'draft',           -- see status machine, context §5
      scheduledAt timestamptz, publishedAt timestamptz, liPostUrn text,
      qstashMessageId text, failReason text, commentFailed boolean default false,
      createdAt timestamptz, updatedAt timestamptz)
styleProfiles(userId uuid pk fk cascade, samples jsonb notNull, derived jsonb, updatedAt)
auditLog(id uuid pk, userId uuid fk cascade, action text notNull, meta jsonb, createdAt)
```

**There is deliberately no api_keys table. Do not add one.**

### T3 — Crypto module
`lib/crypto.ts`: `encrypt(plain: string): Buffer` / `decrypt(blob: Buffer): string` using AES-256-GCM, key = base64-decoded `MASTER_ENCRYPTION_KEY`, fresh 96-bit random nonce per call, nonce+tag stored in the blob. Unit tests: round-trip, tamper detection (flipped byte throws), unique nonces across calls.

### T4 — Auth
Auth.js v5, LinkedIn OIDC provider, scopes `openid profile email w_member_social`. On sign-in callback: upsert `users` (from `sub`, name, email, picture), encrypt `access_token` via T3 and upsert `linkedinConnections` with `tokenExpiresAt` (= now + `expires_in`), `personUrn` = `urn:li:person:{sub}`, store `refresh_token` encrypted **if present** (treat as optional — availability varies). Session cookie: httpOnly, secure, sameSite=lax. Middleware protects `/(product)/app/**`. Log an `auditLog` row on sign-in (action only, no tokens in meta).

### T5 — Unicode formatter
`lib/formatter/unicode.ts`, pure functions, zero deps:
- Styles: `bold`, `italic`, `boldItalic`, `monospace` via Mathematical Alphanumeric Symbols (A–Z a–z 0–9; chars without a codepoint in a style pass through unchanged).
- Helpers: bullet glyphs (•, ▸, →), an invisible line-spacer insert.
- `unformat(text)` restores plain ASCII (round-trip safe).
- `styledRatio(text): number` — fraction of alphanumeric chars that are styled (used by phase 4's accessibility meter; export now).
- Tests: round-trip per style, mixed text, emoji passthrough, `styledRatio` cases.

### T6 — Editor
`/(product)/app/editor`: textarea-first editor. Toolbar applies a style to the current selection via T5. Character counter to 3,000 (count formatted output — styled chars can be multi-byte but LinkedIn counts characters; count Unicode code points). Debounced autosave (750ms) to the drafts API; save-state indicator. Keyboard shortcuts: Cmd/Ctrl+B / I.

### T7 — Preview
`lib/preview/constants.ts`: `{ desktop: { widthPx, fontStack, fontSizePx, lineHeight, clampLines }, mobile: {…} }` — one exported object, values as best-known defaults, comment noting phase 4 moves them to remote config. `lib/preview/measure.ts`: render text into a hidden measured DOM node with those metrics and clamp; return fold index. Preview component: desktop/mobile toggle inside device frames, faded "…see more" at the fold, live-updates from editor. **Calibrate manually against real LinkedIn before finishing** and record the values you shipped in your summary.

### T8 — Draft API + posts list
`POST/GET/PUT/DELETE /api/posts` (Zod-validated, session-required, per-user rate limit 60/min using in-memory limiter for now — Upstash arrives in phase 1). `PUT /api/settings` for `tz` (IANA string validated). Posts list page with status badges (only `draft` exists yet) and delete.

## Guardrails
- No AI, no proxies, no publishing, no scheduling, no marketing pages.
- Do not request any LinkedIn scope beyond the four listed.
- Do not install a rich-text editor framework; the editor is textarea + toolbar by design (LinkedIn posts are plain text + Unicode).

## Definition of Done
- [ ] Fresh clone + `.env` → `pnpm dev` works; sign in with a real LinkedIn account succeeds; `linkedinConnections` row exists with **encrypted** token (verify: bytea, not plaintext).
- [ ] Type a post, bold a sentence, add bullets → autosaves; reload restores it.
- [ ] Preview fold position matches real LinkedIn on 5 fixture posts (short, exactly-at-fold, long, emoji-heavy, line-break-heavy) on desktop and mobile — attach screenshots.
- [ ] `unformat(format(x)) === x` property holds in tests; all tests/lint/typecheck green.
- [ ] `grep -ri "api_key" lib app` returns nothing related to storing user AI keys.
