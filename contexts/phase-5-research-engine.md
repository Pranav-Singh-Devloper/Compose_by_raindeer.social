# Phase 5 — Research-Driven Engine Upgrade
**Objective:** replace Compose's generic generation engine with the 2026 LinkedIn research knowledge layer — real architectures, a multi-candidate hook system, signal-aware CTAs, a structural anti-AI pass, a layered timing engine, employee reshare variants, and (gated) carousels.

**Prerequisites:** Phases 0–4 complete and launched. Read `00-project-context.md` and `01-design-system.md`. This phase ships in **four sub-phases (5a→5d), one build session each** — do NOT attempt all four in one session.

> **Framing invariant (applies to all of 5a–5d, and the blog):** Compose never promises virality. The research is explicit — timing/format tip odds ~10–20%, hook decides ~80% of reads, and "7 of 10 posts go viral" is not a deliverable any tool can guarantee. All UI copy frames this as **"engineered odds"**: raising the median post and increasing breakout *rate*, never a guarantee. This honesty is the brand, not a disclaimer. Any copy that implies guaranteed virality is a failed task.

The two source research documents (`linkedin-viral-post-research.md`, `linkedin-company-page-growth-research.md`) are the fixed knowledge layer and should be committed to the repo (e.g. `docs/research/`) as the citable source for both this engine and the blog. Section references below (§n) point into them.

---

## Sub-phase 5a — Engine core (BUILD FIRST)
The highest-leverage work. Replaces Phase 1's 6 templates and basic hook/CTA handling.

### T1 — Replace framework templates with the 6 research architectures
Rewrite `lib/frameworks/templates.json` (from Phase 1) to the six architectures from viral research §3, each mapped to a **goal** and **input type** so the engine can auto-select:
`story-lesson` (authority/relatability), `how-to` (saves; carousel-friendly), `contrarian` (comments), `data-insight` (authority/saves), `before-after-case-study` (lead-gen; obeys 4-1-1), `observation-question` (comment velocity, low-lift).
Each template carries: the §3 skeleton (hook→conflict→turn→takeaway→CTA rhythm), the recommended hook family, the matched CTA type, the length target (§5.1), and a guardrail note where §3 specifies one (e.g. contrarian ≠ inflammatory; case-study 4-1-1 cadence). Keep the existing versioned-JSON structure so adding an architecture stays a content change. Extend `engine.test.ts` for the new schema.

### T2 — Hook system: generate 3, keep 1 (`lib/frameworks/hooks.ts`)
Implement the §4 hook engine. For each generation, produce **3 hook candidates across different families** (curiosity/knowledge-gap, contrarian, data/specific-number, pain-point-confession, unexpected-comparison — §4.2), each obeying the §4.3 rules: ≤210 chars, works at ~3 mobile lines, one idea, opens a loop, no throat-clearing openers, specificity over adjectives. The engine selects the candidate matching the true payoff (over-promising tanks the saves-to-impression ratio), but the **UI surfaces all 3 so the user can pick** — this is a genuine product moment, not a hidden step. Reuse Phase 0's `measureFold`/preview to verify each hook against the real 210-char/3-line cutoff. Unit-test that 3 distinct-family candidates are produced and each passes the mechanical constraints.

### T3 — Signal-hierarchy CTA system (`lib/frameworks/cta.ts`)
Implement §6. CTAs are generated to trigger the 2026 signal order (saves > sends > substantive comments > dwell), matched to the user's `primary metric` variable: save-focused, send-focused, specific-open-question, or soft-consultative (lead-gen). Enforce the §6 "don'ts" as hard constraints — no "Thoughts?", no engagement-bait ("Comment YES", "Like if you agree", follow-for-follow as primary ask), exactly one CTA per post. Hook and CTA are generated as a **matched pair** (§6 pairing rule) and checked for shared core promise. Unit-test that banned CTA patterns are never emitted and that exactly one CTA is produced.

### T4 — Structural anti-AI self-check (`lib/frameworks/antiAI.ts`)
This is the survival layer (§11 / §1.2 — templated-AI phrasing is throttled at LinkedIn's quality gate before anyone sees it). Implement a **post-draft self-check pass** prioritizing structure over word-swaps:
- **Structural (§11.1, evergreen, weighted highest):** flag uniform sentence length / low burstiness, template paragraphs, hedging where a real POV belongs, triad overuse, transition scaffolding, vagueness (the single biggest lever — every claim should carry a concrete detail/number/name), absent first-person, contraction-free prose. The pass rewrites offenders toward burstiness + specificity + a committed POV.
- **Word/phrase filter (§11.2, tunable):** a maintained blocklist (em-dashes as connective habit — the explicit top ban; "it's not X, it's Y"; delve/leverage/harness/unlock/tapestry/robust/seamless/etc.; "In conclusion"/"Ultimately"; corporate throat-clearing). Store as versioned JSON so it re-tunes without a deploy.
- **Generation-time rule (§11.3):** the real fix is feeding real specifics *up front*, not scrubbing after. If the user's input lacks a concrete specific, the engine **asks one sharp question** to extract one rather than inventing (invented specifics = fabrication risk). Wire this into the intake step.
Unit-test the blocklist catches known offenders and that the specificity-prompt triggers when input has no concrete detail.

### T5 — Intake variables + pipeline wiring (`lib/frameworks/engine.ts`)
Extend the engine to the §12 variable model (persona, niche, audience, geography, language, primary metric, input mode, voice, format). Implement the §12.1 per-post pipeline: intake (extract/request one specific if story mode) → choose architecture from goal+input → choose format → generate 3 hooks → draft body in skeleton + user voice + §5 specs → matched CTA → anti-AI self-check → attach (3–5 plain-text hashtags, link→comment 1) → recommend time (5b) → emit first-90-min checklist (5b). Style profile from Phase 1 feeds the "user voice" step. The generation UI from Phase 1 gets the variable inputs and the 3-hook picker.

**5a Definition of Done:** all six architectures generate coherent, structurally-varied posts (attach one sample each); the hook system produces 3 valid distinct-family candidates surfaced in the UI; banned CTA patterns are provably never emitted; the anti-AI pass measurably increases sentence-length variance and catches blocklist terms on a fixture set; the specificity-prompt fires on input lacking a concrete detail; all tests/lint/typecheck green. Framing invariant honored in all new copy.

---

## Sub-phase 5b — Layered posting-time engine
Replaces Phase 3's simple best-time heuristic (`lib/schedule/besttime.ts`) with the §8 layered model. Layer 1 baseline (Tue–Thu, ~9–11am audience-local, with beat-the-crowd 7–8am and evening 5–7pm as A/B alternatives). Layer 2 geography (anchor to the *audience's* timezone from the new audience/geography variables — US/UK 8am, India 9am, EU 7am beat-the-crowd; the straddle trick for multi-tz). Layer 3 format (carousels 12–2pm/4–6pm; video 12–2pm/5–7pm; text early-morning). Layer 4 industry presets (§8.4). Surface top-3 with human reasons + one A/B alternative, still in the user's IANA tz, still pure heuristic. Add the **first-90-minutes playbook** (§9) as a post-publish action nudge: "post now, then stay 90 min to reply; prime 2–3 real early comments; link in comment 1; don't edit in the first hour." Frequency guidance (§8.5): default 3–5/week, one topic lane, never 2-in-24h. Tests: geography anchoring, format modifier, DST + Asia/Kolkata retained from Phase 3.

## Sub-phase 5c — Employee reshare variants (company-page text feature)
The actually-valuable 80% of "company-page mode" (company research §4, §12) — **no new LinkedIn API scope needed**, it's pure text generation. Given a page post, generate **voice-varied reshare variants for N employees/execs** so the page's content travels through personal networks (where ~80% of brand reach comes from). Each variant is genuinely different in voice/angle, not a copy-paste, and follows the personal-profile hook/CTA/anti-AI rules. This is a generation feature only — publishing still happens from each person's own account. **Explicitly out of scope here:** posting *as* a company page (needs `w_organization_social`, a separate LinkedIn product + review — defer to a scope-gated later phase).

## Sub-phase 5d — Carousels (GATED — build last, verify first)
Document carousels are the highest-reach format (§2), BUT: **first verify whether LinkedIn's API can actually publish a document/PDF carousel via `w_member_social`.** It likely cannot (document upload is restricted), in which case carousels ship as **generate-and-download** (Compose builds the slides; user uploads manually), NOT auto-publish. Do not build the slide-rendering pipeline until this is confirmed — the gate determines whether this is a publish feature or an export feature. Slide spec when built: 6–10 slides, 1080×1350 portrait, one idea per slide, methodology slide for data carousels (§5.1). This is the largest lift in Phase 5 and the least certain to be publishable — sequence it last.

---

## Sequencing note
Ship 5a, verify it against real LinkedIn posts (does the output actually read human and perform?), then 5b, then 5c. Treat 5d as optional/experimental until the API question is answered. Each sub-phase is its own Antigravity session with its own plan → review → walkthrough cycle, exactly like Phases 0–4.
