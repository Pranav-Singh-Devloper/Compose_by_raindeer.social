# Compose (by raindeer.social) — Project Context (paste this into EVERY agent session)

You are implementing **Compose** (full lockup: **Compose — by raindeer.social**), a free BYOK LinkedIn content studio. Users sign in with LinkedIn, write/AI-generate posts using **their own Groq API key** (and optionally their own Tavily key for research), apply Unicode text formatting, preview the exact "…see more" truncation, then publish immediately or schedule.

This file defines global rules. A phase file (`phase-N-*.md`) defines what to build now. **If a phase instruction conflicts with this file, this file wins.**

---

## 1. Stack (fixed — do not substitute)

- **Next.js (App Router, latest stable) + TypeScript strict** — deployed on Vercel
- **Auth.js v5** with LinkedIn OIDC provider (scopes: `openid profile email w_member_social`)
- **Neon Postgres + Drizzle ORM** (no Prisma)
- **Upstash QStash** (scheduled publishing) + **Upstash Redis** (`@upstash/ratelimit`)
- **Nodemailer over Amazon SES SMTP**, wrapped in `lib/mailer/sendMail.ts`
- **Tailwind CSS**, **Zod** on every API input, **Vitest** (unit) + **Playwright** (e2e)
- **Sentry** with `beforeSend` scrubbing

## 2. Non-negotiable invariants (violating any of these = failed phase)

1. **NEVER create an `api_keys` table or persist user Groq/Tavily keys server-side** — not in DB, not in KV, not in logs, not in Sentry, not in analytics. Keys live in the browser (IndexedDB) and transit stateless proxy routes in memory only.
2. **Proxy routes (`app/api/proxy/**`) must never log.** No `console.*`, no request/response body capture, no tracing of headers. An ESLint rule enforces the `console` ban in that directory.
3. **Proxies only reach a hardcoded upstream allow-list** (`api.groq.com`, `api.tavily.com`). No dynamic target URLs (no SSRF surface).
4. **LinkedIn OAuth tokens are encrypted at rest** with AES-256-GCM via `lib/crypto.ts` (96-bit random nonce per encryption, key from `MASTER_ENCRYPTION_KEY` env). Decrypt only inside publish/pre-flight code paths.
5. **Strict CSP on app routes** (`default-src 'self'`); zero third-party scripts under `/app/*`. No ad scripts, no analytics scripts, no session replay in the app.
6. **All API inputs validated with Zod.** All app API routes require a valid session and are rate-limited per user.
7. **Hard delete means hard delete.** Account deletion removes all user rows synchronously (plus best-effort QStash message cleanup).
8. **No hardcoded Groq model IDs anywhere.** The model list is always fetched live from Groq's `/openai/v1/models`.
9. LinkedIn REST calls pin one version constant (`LINKEDIN_API_VERSION`, format `YYYYMM`) and send `X-Restli-Protocol-Version: 2.0.0`.
10. **TypeScript strict; no `any`;** no new dependencies beyond those a phase file names without flagging it in your summary.

## 3. Repository layout

```
raindeer-compose/
├─ app/
│  ├─ (marketing)/          # public pages: landing, /security (phase 4)
│  ├─ (product)/app/        # protected UI: editor, posts list, settings
│  └─ api/
│     ├─ auth/[...nextauth]/route.ts
│     ├─ posts/…            # draft CRUD, publish, schedule
│     ├─ settings/  style-profile/  account/
│     ├─ proxy/groq/…  proxy/tavily/…      # phase 1 — ZERO-LOG ZONE
│     ├─ jobs/publish/route.ts             # QStash-signed only (phase 3)
│     └─ cron/token-nudge/route.ts         # Vercel cron (phase 3)
├─ components/
│  ├─ brand/               # logo lockup, signature SVG draw, platform chip
│  ├─ reactbits/           # copied TS-Tailwind React Bits components (see 01-design-system.md)
│  └─ ui/                  # shared primitives (buttons, inputs, MotionSafe)
├─ lib/
│  ├─ crypto.ts             # AES-256-GCM helpers
│  ├─ db/ (client.ts, schema.ts)
│  ├─ linkedin/ (client.ts, ltf.ts, publish.ts, preflight.ts)
│  ├─ formatter/unicode.ts  # pure, round-trip safe
│  ├─ preview/ (constants.ts, measure.ts)
│  ├─ vault/                # CLIENT-ONLY key storage (IndexedDB + WebCrypto)
│  ├─ frameworks/ (templates.json, engine.ts)
│  ├─ tavily/params.json    # drives the advanced options UI
│  ├─ schedule/ (besttime.ts, qstash.ts)
│  └─ mailer/ (sendMail.ts, templates/)
├─ tests/ (unit/, e2e/)
└─ config/linkedin.ts       # version pin, clamp constants
```

## 4. Environment variables (full set; each phase states which it introduces)

```
DATABASE_URL                    # Neon
AUTH_SECRET  AUTH_LINKEDIN_ID  AUTH_LINKEDIN_SECRET
MASTER_ENCRYPTION_KEY           # 32-byte base64
UPSTASH_REDIS_REST_URL  UPSTASH_REDIS_REST_TOKEN
QSTASH_TOKEN  QSTASH_CURRENT_SIGNING_KEY  QSTASH_NEXT_SIGNING_KEY
SMTP_HOST  SMTP_PORT  SMTP_USER  SMTP_PASS  MAIL_FROM   # SES
CRON_SECRET
SENTRY_DSN
APP_URL                         # e.g. https://compose.raindeer.social
LINKEDIN_API_VERSION            # e.g. 202606
```

Maintain `.env.example` with every variable, dummy values, one-line comments.

## 5. Conventions

- Post status machine: `draft → scheduled → publishing → published | failed` — transitions happen in one place (`lib/posts/status.ts`) with a DB row lock; publishing is idempotent (safe under webhook retries).
- Every user-visible error has a human message + expandable raw detail.
- Unit tests colocated per lib module; run `pnpm test` + `pnpm lint` + `pnpm typecheck` green before declaring a phase done.
- Write commits per task, message format `phaseN: <task summary>`.
- Brand: product **Compose** (full lockup: **Compose — by raindeer.social**), company **raindeer.social** (lowercase domain spelling is intentional — never "reindeer"). All UI follows `01-design-system.md`.

## 6. How to work

1. Read this file, then `01-design-system.md` for any task that touches UI, then the phase file. Do tasks in order.
2. Do not build anything from later phases, even if scaffolding "would be easy."
3. Finish = every item in the phase's **Definition of Done** demonstrably true; list evidence (test output, screenshots, grep results) in your final summary.
