# Phase 3 — Scheduling
**Objective:** schedule posts for future publishing via QStash-signed webhooks with retries and idempotency; best-time suggestions from a timezone-aware heuristic; transactional email (Nodemailer → SES) for failures and token-expiry nudges; cancel/reschedule; token-expiry guardrails in the UI.

**Prerequisites:** Phases 0–2 complete (this phase reuses `publishPost` unchanged). Read `00-project-context.md`.
**Introduces env vars:** `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `CRON_SECRET`.

---

## Tasks (in order)

### T1 — Mailer (`lib/mailer/`)
`sendMail({ to, template, data })` using Nodemailer over SES SMTP (`SMTP_*` envs), from `MAIL_FROM` (e.g. `notify@mail.raindeer.social`). Templates (simple typed functions → subject + text + minimal HTML): `post-failed` (post preview snippet, reason, "Fix & retry" deep link), `reauth-nudge` (days remaining, count of at-risk scheduled posts, one-click reconnect link). Provider-agnostic: nothing outside `lib/mailer/` may import nodemailer. Send failures log to `auditLog` (`action='mail_failed'`) — never throw into calling flows. Include a `pnpm mail:test` script that sends both templates to an address passed as arg. Document (README section) the one-time SES setup: verify `mail.raindeer.social`, SPF/DKIM/DMARC records, escape sandbox.

### T2 — QStash integration (`lib/schedule/qstash.ts`)
`schedulepublish(postId, at: Date)` → QStash publish to `${APP_URL}/api/jobs/publish` with `notBefore` = at, body `{ postId }`, retries 3 (backoff) → returns `messageId`. `cancelSchedule(messageId)` → QStash delete (treat 404 as success — idempotent).

### T3 — Schedule/cancel/reschedule API
- `POST /api/posts/:id/schedule` `{ scheduledAt }` (Zod: ISO datetime, must be ≥5 min future): allowed from `draft` → T2 → persist `scheduledAt`, `qstashMessageId`, status `scheduled` in one transaction; if the QStash call fails, nothing persists.
- `DELETE /api/posts/:id/schedule`: cancel message → status back to `draft`, clear schedule fields.
- Reschedule = cancel + schedule in one endpoint call (accept new `scheduledAt` on POST when already `scheduled`).
- **Token guard:** if `scheduledAt > tokenExpiresAt`, still allow but return `warning: 'token_expires_first'`; UI shows: *"Your LinkedIn connection expires before this goes out — reconnect now or we'll remind you."*

### T4 — Publish webhook (`app/api/jobs/publish`)
Verify the QStash signature (both signing keys) — reject anything unsigned with 401; this route must be callable by QStash **only**. Then call `publishPost(postId)` (phase 2 — already row-locked + idempotent, so QStash redelivery cannot double-post). Map results to HTTP: `published` → 200; transient (`network`, 5xx from LinkedIn, `rate_limited`) → 500 (lets QStash retry); terminal (`auth`, `linkedin_4xx`) → 200 **after** marking `failed` and sending `post-failed` mail (do not let QStash retry a terminal failure). On final exhausted retry (QStash failure callback or a `publishing`-state check), ensure a `post-failed` mail went out exactly once (guard with an `auditLog` lookup).

### T5 — Best-time heuristic (`lib/schedule/besttime.ts`)
Pure function `suggest(tz: string, contentType: string, now: Date): Suggestion[3]` over a static priors table `{ [contentType]: { [weekday 0-6]: { [hourBucket]: score } } }`. Seed sensibly (weekday mid-mornings strong, Tue–Thu peak, weekends weak, `personal-story` tolerating evenings/weekends slightly better) — mark the table `// TUNABLE CONFIG`, values are editorial not sacred. Evaluate the next 7 days **in the user's IANA tz** (users.tz), return top-3 `{ datetime, score, reason }` with human reasons ("Tue 9:30 AM — weekday morning peak for how-to posts"). Unit tests: DST boundary, tz far from UTC (Asia/Kolkata +5:30), always ≥5 min future.

### T6 — Scheduling UI
Schedule button beside Publish → sheet with the 3 suggestions as tappable chips + a datetime picker (user's tz labeled) → confirm → scheduled state on the post card (local-time display, Cancel / Reschedule). Add an **"Add reminder to Google Calendar"** link on scheduled cards: a plain `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=…` URL — **no OAuth, no Calendar API, cosmetic only.** Posts list gains a simple upcoming-schedule (calendar-ish) view grouped by day.

### T7 — Day-50 cron (`app/api/cron/token-nudge`)
Vercel cron, daily. Auth: require `Authorization: Bearer ${CRON_SECRET}`. Query users whose `tokenExpiresAt` is within 10 days AND who have ≥1 `scheduled` post → send `reauth-nudge` (max one per user per 7 days — dedupe via `auditLog`). Add the cron entry to `vercel.json`.

## Guardrails
- Do not build a worker/queue consumer of your own; QStash *is* the scheduler.
- No Google Calendar API/OAuth under any circumstances (template link only).
- No marketing email, no digests — the two transactional templates only.
- Do not touch `publishPost` internals; if it needs a change, flag it instead.

## Definition of Done
- [ ] Schedule a post 10 min out → redeploy the app before T → post publishes on time anyway (QStash held it, not the process).
- [ ] Expired-token simulation on a scheduled post → exactly one `post-failed` email with working "Fix & retry" link → reconnect → retry publishes.
- [ ] Replay the QStash webhook manually with a captured signature → second delivery is a no-op (one LinkedIn post).
- [ ] Unsigned/bad-signature POST to `/api/jobs/publish` → 401.
- [ ] Cancel and reschedule both verified against QStash (message actually deleted/recreated).
- [ ] Suggestions render correctly for an `Asia/Kolkata` user and a `America/Los_Angeles` user (screenshots); DST unit test green.
- [ ] `pnpm mail:test` delivers both templates to a real inbox (not spam-foldered) from the verified subdomain.
