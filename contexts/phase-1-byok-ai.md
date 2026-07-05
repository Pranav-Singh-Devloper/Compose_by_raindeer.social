# Phase 1 — BYOK AI (key vault, proxies, generation, research)
**Objective:** a user pastes their Groq key (and optionally Tavily key) which never leaves the browser except as in-flight request headers; picks any live Groq model; generates posts from 6 framework templates with streaming; researches via Tavily with sane defaults + a fully spec-driven advanced panel.

**Prerequisites:** Phase 0 complete. Read `00-project-context.md` — invariants 1–3 and 8 are the point of this phase.
**Introduces env vars:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN`.

---

## Tasks (in order)

### T1 — Client key vault (`lib/vault/`, client-only)
IndexedDB-backed store supporting **multiple keys per provider**: `{ id, provider: 'groq' | 'tavily', label, key, createdAt, lastUsedAt }` plus an `activeKeyId` per provider. Three storage modes the user chooses in Settings:
1. **Standard** — stored as-is in IndexedDB (default).
2. **Passphrase** — encrypted with WebCrypto AES-GCM, key derived via PBKDF2 (≥600k iterations, random salt); passphrase prompted once per session, held in module scope only.
3. **Session-only** — module-scope variable, never persisted.

Rules: never touch `localStorage`; never place keys in React state that serializes to devtools stores or in URLs; expose `getKey(provider)` returning the **active** key, transparently handling mode. Settings UI: per provider, a list of keys (label + masked display like `gsk_••••1a2b`), **Set active** toggle, **Validate** button per key (models-list ping for Groq, minimal search for Tavily via the proxies below), lastUsedAt, one-click **Wipe** per key. When adding a second Groq key, show inline: *"Heads up: keys from the same Groq account share the same limits — use a different account for fresh limits."* Copy under the input: *"Stored only in this browser. Our servers never save it — verify in the source."*

### T2 — Stateless proxies (`app/api/proxy/**` — ZERO-LOG ZONE)
Routes (session-required; per-user Upstash rate limit 30 req/min, keyed `proxy:{userId}`):
```
POST /api/proxy/groq            → https://api.groq.com/openai/v1/chat/completions   (SSE passthrough)
GET  /api/proxy/groq/models     → https://api.groq.com/openai/v1/models
POST /api/proxy/tavily/search   → https://api.tavily.com/search
POST /api/proxy/tavily/extract  → https://api.tavily.com/extract
```
Contract: forward the caller-supplied key header verbatim; stream responses without buffering; **forward `x-ratelimit-*` and `retry-after` response headers to the client unchanged** (they feed T9's limit meter); pass provider error bodies through with their status codes; upstream hosts are a hardcoded frozen constant; **no console, no Sentry capture of request context, no body reads beyond forwarding**. Also swap phase 0's in-memory limiter on app routes to Upstash now.

### T3 — Sentry with scrubbing
Init Sentry; `beforeSend` strips `Authorization`/`x-api-key` headers, all request bodies on `/api/proxy/*`, and any string matching `gsk_[A-Za-z0-9]+` or `tvly-[A-Za-z0-9-]+` anywhere in the event. Unit-test the scrubber with fixture events.

### T4 — Live model picker
Client fetch of `/api/proxy/groq/models` with the vault key → filter to chat-capable models → 5-min client cache → dropdown. Persist the chosen model id **client-side next to the vault** (it's paired with the key, not our data). If the saved model vanishes from the live list: non-blocking notice + fallback to first available. No model id may appear in committed code (invariant 8).

### T5 — Framework templates
`lib/frameworks/templates.json` — array of:
```json
{ "id": "hook-story-lesson", "name": "Hook → Story → Lesson",
  "description": "…", "slots": ["topic", "audience", "tone", "cta"],
  "system": "…", "fewshot": [{ "input": "…", "output": "…" }] }
```
Write all six: `hook-story-lesson`, `contrarian-take`, `listicle`, `case-study`, `personal-story`, `how-to`. Each system prompt must: enforce LinkedIn conventions (strong ≤2-line hook, short paragraphs, generous line breaks, no hashtag spam, ≤3,000 chars), instruct **plain text output only** (no markdown — formatting is the user's job), and consume an optional `styleProfile` block. Include 1–2 quality few-shot exemplars each (write them yourself; make them genuinely good — this is the product).

`lib/frameworks/engine.ts`: `buildMessages(template, slotValues, styleProfile?, research?)` → OpenAI-format messages. Unit-test slot interpolation and that research context is injected with source attribution instructions.

### T6 — Generation UI
Framework picker (cards) → slot form → **Generate** streams SSE into a result pane → **Insert into editor** / **Regenerate** / **Regenerate hook only** (re-prompt for first 1–2 lines keeping the body). Show which model + framework produced the draft. Store `framework` id on the post row when inserted.

### T7 — Style profile
Settings section: paste 3–5 past posts → `PUT /api/style-profile` (server-stored by design; disclose in UI copy: *"Saved to your account so generations match your voice — delete anytime."*). `derived` = simple computed traits (avg sentence length, emoji rate, line-break rhythm, first/second person ratio). Inject into T5 prompts when present.

### T8 — Tavily research panel
Defaults visible: `search_depth` selector (basic ⚡ / **advanced 🔍 — "recommended"** badge), topic auto-set (`news` if the query smells time-sensitive, else `general`). Collapsed **Advanced** accordion rendered entirely from `lib/tavily/params.json`:
```json
[{ "param": "max_results", "type": "number", "default": 5, "min": 1, "max": 20, "help": "…" }, …]
```
Cover the documented `/search` params (`max_results`, `time_range`, `include_domains`, `exclude_domains`, `include_answer`, `include_raw_content`, `include_images`, …) — **verify the current list against https://docs.tavily.com/documentation/api-reference/endpoint/search while implementing** and match names exactly. Every field pre-filled with our recommended default + per-field reset. Results render as cards (title, snippet, source, date) with **Use in generation** checkboxes → selected results flow into T5's `research` context. **URL → post:** paste an article URL → `/extract` → summary + key stats card → feeds any framework. Research results are ephemeral client state.

### T9 — Groq limit meter + 429 escalation ladder (`lib/limits/`, client-only)
Groq exposes remaining quota **only via response headers** (no query endpoint), with fixed semantics per their docs — encode as a typed parser and **verify empirically on first implementation** (third-party sources conflict):
- `x-ratelimit-{limit,remaining,reset}-requests` → **requests per day (RPD)**
- `x-ratelimit-{limit,remaining,reset}-tokens` → **tokens per minute (TPM)**
- `retry-after` → seconds, present on 429 only
- RPM and tokens-per-day (TPD) limits exist on some models but are **not** in headers — they surface only in the 429 error body, which names the limit that tripped.

**Tracker:** after every Groq response (success or 429), parse headers → upsert snapshot in IndexedDB keyed `(activeKeyId, model)`: `{ rpdLimit, rpdRemaining, rpdResetAt, tpmLimit, tpmRemaining, tpmResetAt, capturedAt }`. Client-only — we never see usage server-side (invariant 1 extends to usage data).

**Meter UI** (beside the model picker): RPD bar prominent (it's the binding free-tier constraint) with reset countdown; TPM as a small secondary "burst" chip; freshness stamp *"as of last request, HH:MM"*. Empty state before any request: *"Updates after your first generation"* + an optional **Check now** probe button (one minimal 1-token completion, explicitly labeled *"uses 1 of today's requests"*). Snapshots are per key **and** per model — switching either switches the meter.

**429 classifier:** parse the error body to identify the limit type, then escalate:
1. **Per-minute (RPM/TPM):** inline toast with `retry-after` countdown, one automatic retry when it elapses.
2. **Daily, this model (RPD/TPD):** banner *"Today's free limit for {model} is used up on this key — resets {time}"* → primary CTA **Switch model**, opening the picker sorted by known RPD headroom (fresh snapshots first, unknown models next, exhausted models greyed with their reset countdowns).
3. **Daily, across models / key exhausted** (user has cycled through or all snapshots show empty): panel offering **Switch key** (if another Groq key is stored) or **Add a backup key** — with the caveat verbatim: *"Keys from the same Groq account share the same limits — add one from a different Groq Cloud account."* Also mention Groq's paid Developer tier as the no-juggling path.

Every switch (model or key) is an explicit user click — the ladder suggests, never acts. Tavily is out of scope for the meter (monthly credit model, no per-response quota headers); leave a `// future` note.

## Guardrails
- Never auto-rotate keys or auto-switch models on 429 — suggestions only, the user clicks. Automated limit circumvention is off the table; user choice is not.
- No publishing to LinkedIn yet. No scheduling. No server-side storage of anything from this phase except `styleProfiles`.
- Do not add streaming/AI SDKs that buffer or log request bodies; hand-rolled `fetch` + SSE parsing is fine and preferred in the proxy path.
- Do not "helpfully" cache Tavily results or Groq responses server-side.

## Definition of Done
- [ ] End-to-end demo: paste keys → validate → pick model → Tavily research on a topic → generate `contrarian-take` with 2 sources attached → streamed result inserted into editor. Only user keys used.
- [ ] Kill the dev server, grep all logs/output for key material and run the Sentry scrubber tests — zero leaks; attach grep evidence.
- [ ] Rate limit demonstrably fires (script 31 rapid proxy calls → 429).
- [ ] Wipe keys → every AI feature degrades gracefully to clear "add your key" prompts.
- [ ] Saved-model-decommissioned path tested by stubbing the models response.
- [ ] `templates.json` passes schema validation in a unit test; all six frameworks generate coherent posts (attach one sample each in the summary).
- [ ] Meter populates RPD + TPM for the active model after one real generation with a correct freshness stamp; **Check now** probe visibly decrements today's requests by exactly one.
- [ ] Stubbed 429 bodies for TPM, RPD, and TPD each route to the correct rung of the escalation ladder; the per-minute rung honors `retry-after` with a visible countdown and single auto-retry.
- [ ] Two Groq keys stored → manual switch changes the active key, the meter flips to that key's snapshots, and the next generation demonstrably uses the new key; the same-account-shares-limits caveat appears when adding a second key.
