# Phase 7 — Trend Discovery (Tavily-Powered Ideation Front-End)
**Objective:** answer *what to write about*, not just *how*. Surface trending, virality-primed LinkedIn topics by monitoring the open-web "headwaters" via Tavily, score them through a LinkedIn-virality model, and hand a grounded topic brief to 5a's writing engine. On-demand for everyone; opt-in server-key scheduling for power users.

**Prerequisites:** Phases 0–4 and 5a–5c complete. Read `00-project-context.md`, `01-design-system.md`, and the source research `docs/research/linkedin-trend-discovery-tavily-research.md` (commit it there). This ships in **four sub-phases (7a→7d), one build session each** — do NOT attempt all four at once.

> **Framing invariant (all of 7a–7d + the blog):** trend discovery raises hit-rate by feeding the writer timely, high-potential topics — it does NOT manufacture virality. And the research's loudest warning is a hard constraint, not a style note: the 2026 "AI-slop" backlash means trend-driven content that reads as AI *underperforms AND erodes trust*. Every topic brief MUST feed 5a's human-voice engine; there is no path that dumps a raw trend into a generic generator. Any such path is a failed task.

> **Central technical constraint (from research §0):** you CANNOT search LinkedIn — it's a walled garden. The entire method is indirect: monitor the upstream news/community/trend-engine sources where professional conversation originates, plus public aggregators, then filter through the LinkedIn-fit model. Never design as if Tavily can see inside LinkedIn, and never scrape gated LinkedIn data (ToS risk).

---

## The two architecture decisions that shape everything (locked)

**1. Key handling — dual path.**
- **On-demand (default, everyone):** user clicks "Find trending topics" while present; their Tavily key stays client-side (IndexedDB), flows through the existing zero-log proxy exactly like Phase 1's research panel. No server storage. Trust promise fully intact.
- **Opt-in server key (power users, scheduling only):** to run autonomous sweeps while the browser is closed, a user may *explicitly opt in* to storing ONE key (Tavily) encrypted server-side. This is a genuine, disclosed exception to "keys never touch our servers" and must be treated exactly like the LinkedIn token: AES-256-GCM via `lib/crypto.ts`, decrypt ONLY in the scheduled-job path, never logged, one-click revoke, and a consent screen that states precisely what changes and what does NOT (Groq key and everything else still never leave the browser). Default is OFF. This path is built in 7c, not before.

**2. Prompt-injection safety.** Autonomous web ingestion is a new security surface. Retrieved content is untrusted: it feeds clustering/scoring/briefing but must NEVER be treated as instructions. Rely on Tavily's agent-firewall AND treat all fetched text as data (the writing/scoring prompts must be structured so retrieved content can't hijack them). This applies from 7a.

---

## Sub-phase 7a — Core discovery loop (BUILD FIRST, on-demand only)
The essential value: seed → sweep → score → brief → hand to 5a. On-demand, client-key, no scheduling, no server storage.

### T1 — Tavily discovery client (`lib/trends/tavily.ts`)
Wrap Tavily Search + Extract through the EXISTING zero-log proxy (extend the Phase 1 Tavily proxy routes; do not add key handling). Params per research §3.3: `topic="news"`, `time_range`/`days` freshness, `include_domains` (niche allowlist), `search_depth="basic"` default. Queries <400 chars, search-style not prompt-style. Async parallel seeds. Enforce the search→filter(`score>0.5`)→extract(`chunks_per_source=3`) control pattern (§3.6). Set params explicitly — never rely on `auto_parameters` (it silently upgrades to 2-credit advanced).

### T2 — Niche source map (`lib/trends/sources.ts`)
The universal trend layer + per-niche `include_domains` from research §4/§7.5 (ai_saas, marketing, fintech, hr, health, …), keyed off the user's existing `niche` variable from 5a's Strategy Blueprint. Versioned config so adding a niche or source is a data change. Include the public-aggregator extraction targets (e.g. a public trending page) as EXTRACT targets, not search.

### T3 — Seed generation + sweep (`lib/trends/pipeline.ts`, stages 1–3)
Stage 1: turn `niche`+`audience`+`geography` into 5–10 sub-query seeds. Stage 2: parallel recency sweep. Stage 3: extract top candidates + aggregator pages with a rerank `query`. All through the proxy with the client key.

### T4 — Cluster, dedup, velocity classify (stages 4–5)
LLM step (through the Groq proxy, user's key) over titles+chunks: merge duplicates into candidate topics with source count + dates + one-line gist. Classify each rising / breakout / peaked / seasonal (§1 Gate 1) from publish-date clustering (burst in last 48–72h = rising) and recent-vs-older source ratio. Drop peaked. **Untrusted-content rule:** the clustering prompt treats retrieved text as data only.

### T5 — Virality-fit scoring (`lib/trends/scoring.ts`, stage 6)
The seven-factor 0–100 rubric from research §6: Velocity 25 / Niche-relevance 20 / LinkedIn-fit 20 / Freshness-window 15 / Saturation 10 / Emotion 5 / Author-fit 5. Tune weights to the user's `primary_metric`. **HARD FILTER:** niche-relevance < 8/20 → discard regardless of total (trendjacking = shadowban risk — the research is emphatic this can lower the whole account's trust score). Threshold: ≥70 queue, 50–69 hold, <50 discard. Unit-test the hard filter and the threshold bands.

### T6 — Topic brief → 5a handoff (stage 7)
For each winning topic, produce the brief (research §7 / §8 contract): topic + 2–3 supporting facts WITH source URLs (for grounding/citation) + recommended architecture (contrarian/how-to/data-drop per 5a) + hook family + angle/POV + trend stage + first-seen date. **This brief feeds 5a's engine directly** — the writer uses it as grounded input, passes the source URLs through so claims are attributable not hallucinated, and runs the full anti-AI pass. There is no generic-generation path.

### T7 — On-demand UI (in the AI Studio)
A "Discover Trends" panel: user clicks, sees a progress state (sweeping → scoring), gets a ranked list of scored topic cards (topic, stage badge, score, why-now, source count, the relevance/fit breakdown). Each card → "Write this" pre-loads the brief into the generation flow. Design per `01-design-system.md`. Show the honest framing (timely topics, not a virality guarantee) and the trend stage so users don't write peaked topics. Reuse the Phase 1 limit meter — this burns both Tavily and Groq credits; show the cost honestly.

**7a Definition of Done:** end-to-end on-demand run using the user's own Tavily + Groq keys produces a ranked list of real, scored, current topics with grounded briefs; the relevance hard-filter provably discards off-lane trends (test); a topic card hands a brief to 5a and generates a grounded, human-voiced post citing the real sources (no fabrication); zero keys server-side; all tests/lint/typecheck green.

---

## Sub-phase 7b — Full pipeline depth (Crawl, Map, aggregators, Google Trends velocity)
Adds the parts that make discovery sharper, still on-demand/client-key. Crawl a high-value source section with `select_paths` for latest posts (§3.2). Map a source's structure before targeted extraction. Public trend-aggregator extraction as a first-class signal. Google Trends velocity cross-check (Rising/Breakout labels; 24h-vs-90d to filter spike-and-fade, §5 stage 5). Credit-budget awareness throughout (research §3.4 cost math; watch the expensive paths). Each addition improves scoring inputs; none changes the key model.

## Sub-phase 7c — Opt-in server-key scheduling (the disclosed exception)
ONLY here does server-side key storage appear. Build: the consent flow + encrypted Tavily-key storage (LinkedIn-token treatment, §above); a daily light sweep (QStash, aligned to the audience's morning per 5b timing) that runs the 7a pipeline server-side and delivers a topic brief (email digest via the Phase 3 mailer, and/or in-app); one-click revoke that hard-deletes the stored key. Reuse Phase 3's QStash + mailer infrastructure. The scheduled job decrypts the key only in-path, never logs it, and respects the credit budget (daily basic sweeps are cheap; cap runs). Consent copy must be exact about what changes. Default OFF; the whole feature is invisible unless a user opts in.

## Sub-phase 7d — Weekly Research digest (the expensive deep report)
The Tavily Research endpoint (§3.2): one weekly call returns a synthesized, cited, STRUCTURED digest of slower-building macro-trends (dynamic 4–250 credits — weekly only, never per-run, §3.4). Structured JSON output schema (§7.4). For server-key opted-in users, this is a weekly deep brief on top of the daily light sweep; for on-demand users, a "deep research" button they trigger manually (and pay for in their own credits). Hard credit caps and `/usage` monitoring so a Research call can't surprise-drain a user.

---

## Cross-cutting guardrails (all sub-phases)
- Every brief feeds 5a's human-voice engine + relevance hard-filter. No generic-generation path. (The anti-slop constraint is the whole reason this is safe to ship.)
- Retrieved web content is untrusted data, never instructions (prompt-injection safety).
- On-demand = client key only. Server key = opt-in, consented, encrypted, revocable, scheduling-only.
- Honest framing: timely topics, not guaranteed virality; show trend stage; never surface peaked topics as fresh.
- Credit honesty: show Tavily + Groq cost; cap the expensive paths; monitor `/usage`.
- Vendor-stat caveat: the research's numbers (Tavily pricing/limits, the Nebius acquisition, trend-tool claims) are directional and change — verify current Tavily API/pricing/limits while implementing 7a, and note the Feb 2026 Nebius acquisition may shift things.

## Sequencing
7a first (the core loop is the whole value — verify it surfaces genuinely current, relevant topics and that the writer produces human-voiced grounded posts from them). Then 7b (depth), 7c (opt-in scheduling — the trust-sensitive one, review carefully), 7d (expensive Research, gated behind credit caps). Each is its own Antigravity session with plan → review → walkthrough.
