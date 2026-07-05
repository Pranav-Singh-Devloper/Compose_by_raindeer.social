# Technical PRD — Compose (by raindeer.social)
### Free BYOK LinkedIn content studio — format, generate, preview, schedule · a raindeer.social product

**Version:** 0.2 (draft) · **Date:** July 2026 · **Owner:** Founder, raindeer.social · **Status:** Pre-build

---

## 1. Summary

A free web app where users sign in with LinkedIn, write or AI-generate posts using **their own Groq API key** (model chosen from a live-fetched list) with optional research via **their own Tavily key**, format text with Unicode styling, preview the exact "…see more" truncation, and publish now or schedule for later. Revenue via a single static sponsor slot and a future pro tier — **no ad networks inside the app** (third-party ad scripts are incompatible with the BYOK trust posture and with our CSP).

Compose is the **prelaunch wedge for raindeer.social** (AI automation for social media management and digital marketing): it earns LinkedIn professionals' trust — and an audience — before the broader platform ships, so every trust decision in this document is also a brand decision.

**Core wedge:** competitors charge $29–49/mo largely to cover their AI costs. BYOK makes our marginal cost per user ≈ $0, so the core product can stay free forever, and radical transparency (open source, keys never stored) is the moat.

---

## 2. Goals and non-goals

### Goals (v1)
1. LinkedIn OIDC sign-in and one-click publish to personal profiles via `w_member_social`.
2. Editor with Unicode formatting (bold, italic, bullets, spacers) + pixel-accurate desktop/mobile preview with see-more truncation.
3. BYOK AI generation: Groq key stored **client-side only**; model list fetched live from Groq's `/openai/v1/models`; 4–6 curated post frameworks ("agents").
4. Optional BYOK research: Tavily search/extract with sane defaults and a collapsed advanced panel mapping 1:1 to Tavily's documented parameters.
5. Scheduling with best-time suggestions (timezone + content-type heuristics), automatic first-comment posting, failure notifications by email.
6. Public `/security` page + open-source repo; provable "your keys never touch our database."

### Non-goals (v1)
- Analytics dashboards or reading users' past posts (`r_member_social` is restricted to select partners — do not design around it).
- Company page posting (`w_organization_social`), X/Instagram/YouTube, image generation, teams/collaboration, mobile apps.
- Managed API keys (server-held keys are a future pro-tier feature with its own security review).
- A general-purpose mailing service. v1 email is **transactional only** (failure alerts, re-auth nudges) behind a `sendMail()` module — that module can later seed a shared raindeer.social mail service, but building one now is scope creep.

---

## 3. Guiding constraints

| # | Constraint | Consequence |
|---|-----------|-------------|
| C1 | AI/search keys are needed **only at compose time** (publishing uses our LinkedIn OAuth token, not the user's keys) | Keys can live 100% in the browser; server never persists them |
| C2 | LinkedIn access tokens expire in ~60 days | Scheduling must pre-flight tokens, nudge re-auth, and handle failure gracefully |
| C3 | Free product, solo builder | Serverless-first, free-tier infra, near-zero ops |
| C4 | Trust is the product | Open source, strict CSP, zero third-party scripts on app routes, aggressive log redaction |

---

## 4. High-level architecture

```
┌────────────────────────────── Browser (Next.js client) ──────────────────────────────┐
│  Editor + Unicode formatter + Preview engine (pure client-side)                      │
│  BYOK vault: Groq/Tavily keys in IndexedDB (optional passphrase enc via WebCrypto)   │
│  Model picker ← live list from Groq /openai/v1/models (via proxy, user's key)        │
└───────┬──────────────────────────────┬───────────────────────────────┬───────────────┘
        │ (keys in Authorization        │ session cookie                │
        │  header, per-request only)    │                               │
        ▼                               ▼                               ▼
┌─ Edge proxies (stateless) ─┐   ┌─ App API (Next.js routes) ─┐   ┌─ Auth.js ──────────┐
│ /api/proxy/groq   → Groq   │   │ drafts, schedule, settings │   │ LinkedIn OIDC +    │
│ /api/proxy/tavily → Tavily │   │ style profiles, delete-all │   │ w_member_social    │
│ streams SSE, ZERO logging, │   └──────────┬─────────────────┘   └──────────┬─────────┘
│ rate-limited per session   │              │                                │
└────────────────────────────┘              ▼                                ▼
                                   ┌─ Postgres (Neon) ─┐          LinkedIn tokens
                                   │ users, posts,     │◄── AES-256-GCM encrypted at rest
                                   │ li_connections,   │
                                   │ style_profiles    │   ┌─ Upstash QStash ─────────┐
                                   └───────┬───────────┘   │ scheduled delivery @ T   │
                                           │               └───────────┬──────────────┘
                                           ▼                           ▼
                                   ┌─ /api/jobs/publish (QStash-signed webhook) ────────┐
                                   │ verify sig → decrypt token → pre-flight →          │
                                   │ POST /rest/posts → POST first comment →            │
                                   │ mark published | retry | fail → email alert        │
                                   └────────────────────────────────────────────────────┘
```

**The invariant that everything hangs on:** user AI keys flow browser → proxy → provider **within a single request lifecycle**, in memory only. There is no `api_keys` table. Its absence is a feature and is documented publicly.

---

## 5. Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | **Next.js (App Router, latest stable) + TypeScript** on **Vercel** | One deploy target for UI, API routes, and edge proxies; free hobby tier to start |
| Auth | **Auth.js v5** with LinkedIn provider (`openid profile email w_member_social`) | Full control over persisting/refreshing the LinkedIn token (Supabase Auth hides it) |
| Database | **Neon Postgres** + **Drizzle ORM** | Serverless Postgres, generous free tier; Drizzle is edge-compatible and light |
| Scheduling | **Upstash QStash** | "Deliver this signed webhook at time T" with built-in retries — no worker to babysit |
| Rate limiting | **Upstash Redis** (`@upstash/ratelimit`) | Protect proxies from abuse (leaked session ≠ drained user key) |
| Email | **Nodemailer over an SMTP relay (Amazon SES)** | Nodemailer is a client library, not a mail service — pair it with SES SMTP (~$0.10/1k emails) on a `mail.raindeer.social` subdomain with SPF/DKIM/DMARC configured. Wrap in a `sendMail()` module so the relay is swappable. Never self-host SMTP: a spam-foldered re-auth nudge = a silently failed scheduled post |
| Errors | **Sentry** with `beforeSend` scrubber | Strip `Authorization` headers, request bodies on proxy routes, token fields |
| Analytics | **Plausible or Umami** — marketing pages ONLY | Zero third-party scripts on `/app/*`; keeps CSP strict and the trust story honest |
| Secrets | Vercel encrypted env vars; app-layer AES-256-GCM master key | Upgrade path: AWS KMS envelope encryption when revenue justifies it |
| Repo | Public GitHub monorepo, MIT or BSL | The `/security` page links to the exact proxy + crypto source files |

---

## 6. LinkedIn integration

### 6.1 Products & scopes
Developer Portal app with two self-serve products: **"Sign In with LinkedIn using OpenID Connect"** and **"Share on LinkedIn"**. Requested scopes: `openid`, `profile`, `email`, `w_member_social`. Nothing else — minimal scopes ease review and user consent.

### 6.2 Token lifecycle
- On OAuth callback, persist `access_token` (encrypted), `expires_at`, and `refresh_token` if issued (refresh availability varies by program tier — **treat refresh as best-effort, never assumed**).
- **Day-50 job** (Vercel cron, daily): users with tokens expiring in ≤10 days who have scheduled posts → nudge email with one-click re-auth link.
- **Scheduling guard:** UI warns when a chosen time falls after `expires_at` ("Your LinkedIn connection expires before this post goes out — reconnect now or we'll remind you").
- **Pre-flight at publish time:** cheap authenticated call (`/v2/userinfo`) before posting; on 401 → attempt refresh → else mark `failed:auth`, email user, keep draft intact for one-click retry after re-auth.

### 6.3 Publishing
- **Endpoint:** `POST https://api.linkedin.com/rest/posts` with headers `LinkedIn-Version: <pinned YYYYMM>` and `X-Restli-Protocol-Version: 2.0.0`. Pin the version in one config constant; bump deliberately.
- **Payload:** `author: urn:li:person:{sub}`, `commentary`, `visibility: PUBLIC`, `distribution.feedDistribution: MAIN_FEED`, `lifecycleState: PUBLISHED`.
- **Little Text Format gotcha:** LinkedIn's `commentary` field treats `( ) { } [ ] < > @ | * _ ~ #` as control characters. Ship an `escapeLtf()` utility with unit tests; apply after Unicode formatting, at the API boundary only (never show escaped text in preview).
- **First comment:** on successful post, `POST /rest/socialActions/{postUrn}/comments` (covered by `w_member_social`'s post/comment/like grant). Failure here must NOT fail the post — record `comment_failed`, surface in UI.
- **Idempotency:** `posts.status` transitions `scheduled → publishing → published|failed` with a DB row lock; QStash retries must not double-post. Store returned post URN.
- **Rate limits:** member-level posting limits are low (~100/day) but irrelevant at our usage; still surface LinkedIn 429s verbatim to the user.

---

## 7. BYOK key management (the differentiator)

### 7.1 Client-side vault
- Keys stored in **IndexedDB** under the app origin. Modes: (a) plain (default), (b) passphrase-encrypted via WebCrypto AES-GCM with PBKDF2-derived key (prompt per session), (c) session-only (never persisted).
- Never in `localStorage` sync'd stores, never in URLs, never in Redux devtools state (keep in a module-scoped store excluded from serialization).
- UI shows masked key (`gsk_••••1a2b`), provider, "last used" timestamp (tracked client-side), validate-before-save ping, and one-click wipe.

### 7.2 Stateless proxy contract
Direct browser→provider calls are preferred wherever provider CORS allows (verify per provider at build time); the proxy is the universal fallback and the abuse-control point.

```
POST /api/proxy/groq      → https://api.groq.com/openai/v1/chat/completions (SSE passthrough)
GET  /api/proxy/groq/models → https://api.groq.com/openai/v1/models
POST /api/proxy/tavily/search  → https://api.tavily.com/search
POST /api/proxy/tavily/extract → https://api.tavily.com/extract
```

Proxy rules (enforced in code, verifiable in the public repo):
1. Forward the `Authorization` / API-key header from the incoming request; **never read it into logs, traces, or error reports** (route-level Sentry scrub + `console` lint ban).
2. No request/response body persistence. Streaming passthrough.
3. Allow-list of upstream hosts hardcoded — the proxy cannot be aimed anywhere else (no SSRF surface).
4. Requires a valid session cookie + Upstash rate limit (e.g. 30 req/min/user) so a leaked session can't drain someone's key.
5. Pass through provider error bodies verbatim (users debug their own keys/quotas).

### 7.3 Threat model (published on /security)

| Threat | Exposure | Mitigation |
|---|---|---|
| Our DB breached | LinkedIn tokens (encrypted), drafts | AES-256-GCM at app layer; master key not in DB; **no AI keys exist to steal** |
| XSS in app | Could read IndexedDB keys | Strict CSP (`default-src 'self'`, no third-party scripts on `/app/*`), no `dangerouslySetInnerHTML`, DOMPurify on AI output, dependency audit in CI |
| Proxy compromise | In-flight keys during requests | Open-source proxy code, minimal deps, no logging by construction; users may use session-only mode |
| Malicious insider/us | Same as proxy | Public code + reproducible claims; "verify, don't trust" positioning |

---

## 8. AI layer

### 8.1 Live model picker
`GET /api/proxy/groq/models` with the user's key → filter to chat-capable models → cache client-side 5 min. If a user's saved default model disappears from the list (decommissioned), show a non-blocking notice and fall back to the first available model. Zero hardcoded model IDs anywhere.

### 8.2 Framework "agents" (v1: prompt templates, not autonomy)
Ship 4–6 curated frameworks, each = system prompt + 2 few-shot exemplars + variable slots (topic, audience, tone, CTA):
`hook-story-lesson` · `contrarian-take` · `listicle` · `case-study` · `personal-story` · `how-to`.
Streaming via SSE through the proxy. Regenerate-section support (hook only / body only). Templates live in versioned JSON so adding one is a content change, not a deploy risk.

### 8.3 Voice profile
User pastes 3–5 of their past posts (manual — API reading is out of scope, see non-goals). Store in `style_profiles` (server-side, plainly disclosed, hard-deletable). Derived traits (sentence length, emoji use, line-break rhythm) injected into generation prompts.

---

## 9. Research layer (Tavily)

- **Defaults shown:** `search_depth` selector (basic ⚡ / advanced 🔍 — advanced marked "recommended"), topic auto-set (`news` when recency detected in the topic, else `general`).
- **Advanced accordion (collapsed):** maps 1:1 to Tavily's documented `/search` parameters — `max_results`, `time_range`, `include_domains`, `exclude_domains`, `include_answer`, `include_raw_content`, etc. Render this panel **from a param-spec JSON** we maintain against their docs, so new Tavily params are a JSON edit, not a UI rebuild. Every field pre-filled with our recommended default and a reset button.
- **"URL → post":** Tavily `/extract` on a pasted article URL → summary + key stats with source attribution → feeds any framework agent. This is the flagship Tavily feature; generic search is secondary.
- Results are ephemeral (client state only) unless attached to a draft.

---

## 10. Formatting & preview engine

- **Unicode transformer:** pure TS lib mapping A–Z/a–z/0–9 → Mathematical Alphanumeric Symbols (bold, italic, bold-italic, monospace) + bullet glyphs + invisible spacers. Round-trip safe (un-format back to plain).
- **Accessibility meter:** % of characters that are styled Unicode; >~30% shows a warning ("screen readers can't read this; LinkedIn search can't index it"). Our honesty feature — keep it.
- **See-more preview:** DOM-measured rendering using LinkedIn's font stack at feed widths, with **clamp constants (lines-before-fold, container px) in remote config** — LinkedIn changes these; we recalibrate without deploying. Weekly Playwright snapshot test against a fixture post flags drift. Desktop + mobile device frames, toggle.
- Character counter (3,000 limit), emoji picker, saved snippets/hooks.

---

## 11. Scheduling pipeline

1. User picks a time (or accepts suggestion) → draft saved, `status=scheduled`, QStash message created targeting `/api/jobs/publish?postId=…` at T (store `qstash_message_id` for cancel/reschedule).
2. At T, QStash calls the webhook. Handler: **verify QStash signature** → row-lock post → pre-flight token → publish (§6.3) → first comment → `status=published`.
3. Failures: QStash auto-retries transient errors (backoff ×3); terminal failure → `status=failed` + reason enum (`auth`, `linkedin_4xx`, `rate_limited`, `unknown`) → failure email with one-click "fix & retry" deep link.
4. Cancel/reschedule = delete QStash message + update row (single transaction-ish flow; QStash delete is idempotent).

**Best-time suggestion (pure heuristic, no external service):** static prior table `weekday × hour-bucket × content_type → score`, seeded from published LinkedIn engagement research; evaluated in the **user's IANA timezone** (browser-detected, editable in settings). Surface top-3 slots with a one-line rationale. Optional cosmetic "add reminder to Google Calendar" link (a `calendar.google.com/render?action=TEMPLATE` URL — no OAuth, no API, no stored calendar access). v2: adjust priors from user-reported results.

---

## 12. Data model (Drizzle/Postgres)

```sql
users              (id pk, li_sub unique, name, avatar_url, email, tz text default 'UTC',
                    created_at, deleted_at)
linkedin_connections (user_id fk unique, person_urn, access_token_enc bytea,
                    refresh_token_enc bytea null, token_expires_at, scopes text[],
                    updated_at)
posts              (id pk, user_id fk, body_raw text, body_formatted text,
                    first_comment text null, framework text null,
                    status enum(draft|scheduled|publishing|published|failed),
                    scheduled_at timestamptz null, published_at null,
                    li_post_urn null, qstash_message_id null,
                    fail_reason enum null, comment_failed bool default false,
                    created_at, updated_at)
style_profiles     (user_id fk unique, samples jsonb, derived jsonb, updated_at)
audit_log          (id, user_id, action, meta jsonb, created_at)   -- auth + publish events only
-- Deliberately absent: api_keys. Documented on /security.
```

**Deletion:** account delete = hard delete of all rows + best-effort QStash message cleanup, synchronous, no soft-delete retention. Drafts and scheduled posts are the only user content we store — say so plainly at the point of saving.

---

## 13. API surface (App API — session-cookie auth, CSRF-protected)

```
POST   /api/posts                    create/update draft
POST   /api/posts/:id/publish        publish now
POST   /api/posts/:id/schedule       {scheduled_at}
DELETE /api/posts/:id/schedule       cancel
GET    /api/posts?status=…           list
PUT    /api/settings                 tz, preferences
PUT    /api/style-profile            samples
DELETE /api/account                  hard delete everything
POST   /api/jobs/publish             QStash-signed only (rejects other callers)
GET    /api/cron/token-nudge         Vercel cron, protected by CRON_SECRET
```

Proxy routes as in §7.2. All app routes: Zod-validated input, per-user rate limits.

---

## 14. Security, privacy, transparency checklist

- [ ] CSP: `default-src 'self'`; no third-party scripts on `/app/*`; sponsor slot on marketing pages is a static image + link, never a script.
- [ ] `escapeLtf`, DOMPurify, and Unicode transformer each have exhaustive unit tests (these are the injection surfaces).
- [ ] Log redaction middleware on proxy + auth routes; Sentry `beforeSend` strips headers/bodies; ESLint rule banning `console.*` in `proxy/**`.
- [ ] LinkedIn tokens: AES-256-GCM, 96-bit random nonce per encryption, master key rotation procedure documented; decrypt only inside publish/pre-flight handlers.
- [ ] `/security` page: where keys live (with source links), what we store (drafts, schedules, LinkedIn token — encrypted), what we can never see (your Groq/Tavily keys), deletion semantics, disclosure contact.
- [ ] GDPR basics: export-my-data endpoint (JSON of §12 rows), hard delete, no trackers on app = no consent banner needed there.
- [ ] Dependabot + `npm audit` in CI; lockfile pinned; minimal proxy dependencies (ideally zero beyond the framework).

---

## 15. Observability & cost

- **Health:** QStash dead-letter alerting → email; daily cron summarizing failed posts; Sentry for exceptions; uptime ping on `/api/health`.
- **Product metrics without spying:** count events server-side only where they already exist (posts published, schedules created). No content analytics, no session replay.
- **Cost at launch (≈0–2k users):** Vercel Hobby→Pro ($0–20), Neon free, Upstash free tiers, Amazon SES (~$0.10 per 1,000 emails — pennies), Sentry free, domain — **≈ $0–25/mo total.** This is the BYOK payoff; publish the number on the landing page as proof the free tier is sustainable.

---

## 16. Milestones

| Phase | Scope | Exit criteria |
|---|---|---|
| **M0 — Foundation** (wk 1–2) | Auth.js LinkedIn OIDC, DB schema, editor, Unicode formatter, preview v1 | Sign in → format → preview matches live LinkedIn on 5 fixture posts |
| **M1 — BYOK AI** (wk 3–4) | Key vault, proxies, live model picker, 4 frameworks, streaming, Tavily search+extract with advanced panel | Generate a research-backed post end-to-end using only user keys; zero keys in any server log (verified) |
| **M2 — Publish** (wk 5) | Publish-now, `escapeLtf`, first comment, error surfaces | 50 real posts published incl. comment; LTF edge cases green |
| **M3 — Scheduling** (wk 6–7) | QStash pipeline, best-time heuristic, day-50 nudges, failure emails, cancel/reschedule | Scheduled post survives a redeploy; simulated expired-token path notifies + recovers |
| **M4 — Trust & launch** (wk 8) | Open-source cleanup, /security page, accessibility meter, data export/delete, Playwright preview drift test | External reviewer can verify key claims from the repo alone |

---

## 17. Open questions & risks

1. **LinkedIn refresh tokens** — availability at our tier must be verified empirically in M0; architecture assumes worst case (nudge-based re-auth) and treats refresh as a bonus.
2. **Provider CORS** — test Groq/Tavily browser-direct calls in M1; proxy is the guaranteed path either way.
3. **Preview drift** — LinkedIn UI changes will silently break truncation accuracy; remote-config constants + weekly snapshot test is the mitigation, manual recalibration is the cost.
4. **LinkedIn ToS optics** — we use only official APIs with per-user consent (compliant), but LinkedIn has historically been unfriendly to third-party tooling; keep the app's LinkedIn Developer listing scrupulously accurate.
5. **Abuse** — free AI-adjacent tools attract spam; per-user proxy rate limits + LinkedIn's own member limits are v1 controls; revisit if publish volume anomalies appear.
