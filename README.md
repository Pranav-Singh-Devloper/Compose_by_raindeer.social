# Compose — by raindeer.social

**Compose** (full lockup: **Compose — by raindeer.social**) is a free, secure, Bring-Your-Own-Key (BYOK) LinkedIn content studio.

Write and AI-generate structured posts using **your own Groq API key** (and optionally **Tavily API key** for research), apply accessible Unicode text formatting, preview the exact "…see more" truncation fold, and publish immediately or schedule posts.

## Architecture Diagram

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

## Verify Our Claims

Our platform is built on a "verify, don't trust" policy. You can verify every security claim directly from the source code links published on our public [/security](https://compose.raindeer.social/security) page:
- **Client-Side Key Vault**: [lib/vault/vault.ts](lib/vault/vault.ts)
- **Zero-Log Proxy**: [lib/proxyHelper.ts](lib/proxyHelper.ts) and console log enforcement in [eslint.config.mjs](eslint.config.mjs)
- **LinkedIn Token Encryption**: [lib/crypto.ts](lib/crypto.ts)
- **No API Keys persistent table**: [lib/db/schema.ts](lib/db/schema.ts)

---

## Self-Hosting Quickstart

### 1. Prerequisites
- **Node.js** v20+ and **pnpm**
- **Neon Postgres** database instance
- **Upstash QStash** & **Redis** accounts
- **Amazon SES SMTP** credentials
- **LinkedIn Developer App** (w_member_social permissions enabled)

### 2. Environment Variables Configuration

Copy `.env.example` to `.env` and fill out:

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | Neon Postgres Database URI | `postgresql://user:pass@ep-flat-feather.aws.neon.tech/neondb` |
| `AUTH_SECRET` | Auth.js secret key | `generate-with-openssl-rand` |
| `AUTH_LINKEDIN_ID` | LinkedIn OAuth App Client ID | `8604wg3t9gjift` |
| `AUTH_LINKEDIN_SECRET`| LinkedIn OAuth App Client Secret | `WPL_AP1.qWXQ04dto...` |
| `MASTER_ENCRYPTION_KEY`| 32-byte base64 key for token encryption | `generate-with-openssl-rand-base64-32` |
| `UPSTASH_REDIS_REST_URL`| Upstash Redis REST API URL | `https://whole-honeybee.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN`| Upstash Redis REST Token | `gQAAAAAAAZEwAA...` |
| `QSTASH_TOKEN` | Upstash QStash REST Token | `eyJVc2VySUQiOi...` |
| `QSTASH_CURRENT_SIGNING_KEY`| Upstash QStash Current Signing Key | `sig_5D8CjgyPE...` |
| `QSTASH_NEXT_SIGNING_KEY`| Upstash QStash Next Signing Key | `sig_7YjokPg9i...` |
| `SMTP_HOST` | SES SMTP Host server | `smtp.gmail.com` / AWS SES Endpoint |
| `SMTP_PORT` | SMTP Port | `587` |
| `SMTP_USER` | SMTP Username | `team@raindeer.social` |
| `SMTP_PASS` | SMTP Password | `your_smtp_pass` |
| `SMTP_FROM` | SMTP sender email address | `team@raindeer.social` |
| `CRON_SECRET` | Security secret for daily nudge cron | `your_secret_cron_token` |
| `APP_URL` | Base application URL | `http://localhost:3000` |
| `LINKEDIN_API_VERSION` | LinkedIn REST API Version Pinned | `202606` |

### 3. Installation and Development

Install project dependencies:
```bash
pnpm install
```

Push database schema to Neon Postgres:
```bash
npx drizzle-kit push
```

Start the local development server:
```bash
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) to access the application.

### 4. Running Tests
```bash
# Run unit and integration tests
pnpm test

# Run e2e tests
npx playwright test
```
