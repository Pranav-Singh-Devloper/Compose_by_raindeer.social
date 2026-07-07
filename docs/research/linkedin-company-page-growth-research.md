# LinkedIn Company Page Growth Engine — Research & System Spec (2026)

Companion to the personal-profile spec. Where that document optimized a single voice for feed virality, this one addresses a structurally harder problem: **growing a company page and getting reach from page-authored posts.** Same runtime-variable model (your app supplies persona/niche/audience/geography/etc.); this is the fixed knowledge layer for *company-page mode*.

Cross-references to the personal spec are marked **[P§x]** — the mechanics of hooks, length, the anti-AI style guide, the first-90-minutes playbook, and posting-time geography all carry over and aren't repeated in full here.

---

## 0. Read this first — the brutal reality, and the model that actually works

**The single most important fact:** on LinkedIn in 2026, a company page is **infrastructure, not a distribution channel.** Every large dataset says the same thing, and it's not close:

- **Company-page organic reach fell ~60–66% between 2024 and 2026.** This is a deliberate structural realignment, not a fluctuation. Pages now reach only **~1.6% of their own followers** on an average post, and page content is **~1–2% of the total feed** (some sources say ~5% of feed *allocation*; personal profiles get ~65%).
- **Identical content performs ~2.75x–5.6x better from a person than from the page.** Personal profiles get **561% more reach**, **2.75x more impressions**, and **5x more engagement** than the same post from a company page (Refine Labs found 2.75x impressions / 5x engagement even with 46% *fewer* followers). A page post is initially shown to just **2–5% of followers** as its velocity test.
- **Your employees' aggregate network is ~10x the size of your follower list**, and employee posts are ~2x more likely to be engaged with. Yet only ~3% of employees ever share — and those shares already generate ~30% of total company engagement. The upside is enormous and mostly untapped.

**So the honest reframe of "7 of 10 posts go viral":** for a *company page*, page-authored organic virality is structurally throttled and cannot be engineered to a 70% hit rate — that goal is even less applicable here than for personal profiles **[P§0]**. What *does* scale a brand's LinkedIn presence is a **three-layer system**:

1. **The page as foundation** — fully optimized for trust, search, and as a content repository (§3).
2. **Employee + executive advocacy as the real distribution engine** — the page's content flows *through people* (§4). This is where 80% of the reach comes from.
3. **Paid amplification as the multiplier** — especially **Thought Leader Ads**, which let the page put budget behind *personal* posts (§5).

If your product is a post-writing agent, the highest-leverage thing it can do in company-page mode is **not** just "write a good page post" — it's **write the page post AND generate voice-varied reshare variants for N employees/execs** (§4.4, §12). That's the mechanic that actually moves the numbers.

*(Source caveat, as in the personal spec: much of this is from marketing-tool blogs with self-interested stats that conflict — carousel engagement is cited anywhere from 6.6% to 40.5%. Lean on the larger studies — Richard van der Blom's Algorithm Insights, DSMN8's 110k-post and 500k-post advocacy studies, Sprout, LinkedIn's own docs — and treat single-vendor figures as directional. Re-verify quarterly; LinkedIn shipped page-relevant changes throughout late 2025 and 2026, including limiting advanced page analytics to Premium.)*

---

## 1. How the algorithm treats pages specifically

Everything in **[P§1]** (the 360Brew model, the three gates, the signal hierarchy of saves > sends > substantive comments > dwell) still applies. The page-specific differences:

- **Structural down-weighting.** LinkedIn hard-caps page distribution because users open the app to learn from *peers*, not logos. Corporate announcements don't drive the daily return-visits LinkedIn optimizes for. This is a design choice, not something to "beat."
- **The page is judged on the same depth signals**, but starts from a far smaller test audience (2–5% of followers). Which means **early team engagement in the first 60 minutes is even more decisive for a page than for a person** — there's less organic velocity to begin with, so a coordinated burst of *genuine* early comments from employees is often what pushes a page post past its test gate.
- **The page's own activity is a ranking input.** Pages that regularly *respond to comments and interact with employee content* get preferential distribution. An inert page that only broadcasts is penalized twice — once structurally, once for being one-directional.
- **Page profile completeness feeds distribution.** Fully completed, regularly-updated pages get **~30–38% more organic visibility** (up to ~63% vs. a minimally-maintained page). Precise industry categorization, a filled Specialties section with keywords, current About, consistent visual identity, and Showcase Pages all factor in.
- **Verified pages** reportedly see a ~2.4x engagement uplift — verify the page.

---

## 2. The three-layer growth model (the strategic spine)

| Layer | Role | Where reach comes from | Owner |
|---|---|---|---|
| **1. Page (infrastructure)** | Trust, legitimacy, SEO/discoverability, content repository, announcement hub, recruiting surface | Small direct reach; large *indirect* value (people research you here, Google/AI cite it) | Marketing |
| **2. Advocacy (engine)** | Employees + execs post/reshare in their own voice; page content travels through personal networks | ~80% of real brand reach and nearly all high-trust engagement | Everyone; enabled by Marketing |
| **3. Paid (multiplier)** | Thought Leader Ads on personal/exec posts, Sponsored Content, Follower Ads, newsletter promotion | Guaranteed incremental reach; the *only* reliable way to broaden page-origin content | Marketing/Ads |

**Golden ratio of effort:** put your *best* content-creation energy into Layer 2 (people), maintain Layer 1 properly but don't over-invest creative there, and use Layer 3 to amplify whatever proves it works organically in Layer 2.

---

## 3. Layer 1 — The page as a discoverable foundation

The page's job is to win *search and trust*, not the feed. Optimize it as a **"Search Everywhere Optimization"** asset — LinkedIn pages rank in Google (especially branded and service queries), appear in Bing knowledge panels, and are increasingly **cited by AI search engines (ChatGPT, Perplexity)** thanks to LinkedIn's domain authority and structured business data.

### 3.1 On-page SEO / discoverability checklist
- **Tagline (the intro line):** front-load your most important keywords. Google displays ~**156 characters** of page text in results, so the elevator pitch's first words matter most.
- **About / overview:** keyword-rich but natural (no stuffing — detected and deprioritized as on Google). A workable frame: Vision → Mission → Values → Positioning → Tagline → Products/Services.
- **Specialties section:** pure keyword real estate — list the exact terms your audience searches (mirror *their* vocabulary, not internal jargon).
- **Industry + subcategory:** precise categorization directly aids distribution and search.
- **Custom URL** matching the exact brand name (cited ~48% higher recall in third-party search). Keep **NAP (name/address/phone) consistent** between LinkedIn and your website for entity/domain alignment.
- **Completeness is a near-binary lever:** fill *every* field, keep logo (300×300) and cover (1128×191) current, add a custom CTA button, keep it fresh. Completed pages get materially more visibility (§1).

### 3.2 The page archetypes (use the right container)
- **Company Page** — the hub.
- **Showcase Pages** — sub-brands, divisions, or distinct audiences (e.g. PwC runs separate Showcase Pages for sustainability vs. digital trust; PepsiCo for Gatorade divisions). Use these when one audience segment needs its own focused feed and keyword footprint.
- **Product Pages** — for specific products, with reviews/skills and a way to gather interest.
- **Services Page** — a *free* searchable landing page listing offerings; surfaces in LinkedIn search when someone searches a service term, and **auto-activates Page Messaging** so any member can contact you free regardless of connection degree. **Eligibility: pages with ≤500 employees only** (not Showcase/University pages). High-value free inbound most competitors ignore.
- **University Pages** — for institutions.

### 3.3 What the page is genuinely good for (don't abandon it)
Legitimacy when prospects research you (79% of B2B buyers research vendors on LinkedIn), a content repository, announcement/awards/milestone hub, recruiting surface, and the canonical thing employees reshare *from*. Build it well, maintain it consistently, but route your best creative into people.

---

## 4. Layer 2 — Employee & executive advocacy (the actual engine)

This is where a company "grows on LinkedIn" in 2026. The numbers again: **561% more reach**, **8x more engagement**, **~200% higher CTR**, employee traffic converts at **~2.5x** brand traffic, and **92% of B2B buyers trust employee recommendations over ads** (people are ~3x more likely to trust an employee than a brand — or even the CEO — account).

### 4.1 Two sub-engines
- **Executive/founder-led ("CEO content").** CEO/founder posts generate **~4x more engagement** than average page posts, and a founder with a few thousand followers can out-generate a 50k-follower page. Prioritize getting 1–3 leaders posting consistently in their own voice. This is the single highest-ROI move.
- **Broad employee advocacy.** Each employee's first-degree network barely overlaps with the page's, so every participant is net-new reach. The goal is *participation rate*, not perfection.

### 4.2 Why most advocacy programs fail (design around this)
The fatal assumption is treating **employees as distribution channels** — handing them copy-paste text or pre-written reshares. LinkedIn rewards *individual perspective*, not repeated identical messaging; the algorithm penalizes mass-identical sharing, and worse, forced/robotic posts kill participation within weeks. **The model must shift from "share our content" to "create in your own voice, with our help."**

### 4.3 The mechanics of a program that works
- **Make it easy and optional.** Never mandate. Provide *raw material*, not finished posts.
- **A shared "story-prompt" library.** Questions employees answer in their own words: "What's the most interesting problem you solved this week?", "What did a customer teach you recently?", "What's a hot take from your corner of the business?" This is the single most effective tool — and exactly where an AI agent slots in (§4.4).
- **Content types that suit real people** (not press releases): behind-the-scenes/day-in-the-life, project learnings, team wins, event/conference takeaways, anonymized customer stories, collaboration moments, milestones/recognition, and contrarian industry takes. Authentic employee stories out-engage product announcements **~3–5x**.
- **Coordinate the first hour.** When an employee or the page posts, alert the team (e.g. Slack) to add *genuine, substantive* early comments — this triggers the velocity that gets past the test gate. (Not "great post!" spam — real replies; automated/pod engagement is detected and now gets *comment visibility reduced*.)
- **Incentivize lightly.** Monthly recognition for the most-engaged advocate, gamification, or tying LinkedIn activity to goals for customer-facing roles. Formal programs correlate with ~58% better talent attraction and up to ~20% revenue growth, and high-growth companies are 2x more likely to run one.
- **Train and set guardrails.** Light personal-branding training + clear do/don't guidance reduces both hesitation and reputational risk.

### 4.4 The agent's role in advocacy (the product opportunity)
Because the winning pattern is "same core idea, N different authentic voices," a post-writing agent is ideally positioned to:
1. Take one core message/asset (a launch, a data point, a milestone).
2. Generate **the page version** (brand voice, §6).
3. Generate **distinct reshare variants per employee/exec** — each in that person's voice, angle, and seniority, each passing the anti-AI structural checks **[P§11]**, none identical (mass-identical = penalized).
4. Supply **story-prompt outputs**: turn a one-line answer from an employee into a finished post in *their* voice.
The variants must genuinely differ in wording, structure, and POV — this is both an algorithmic requirement and the whole point of advocacy.

---

## 5. Layer 3 — Paid amplification (the multiplier)

Since page-origin content is structurally capped, paid is the reliable way to broaden it — and 2026 gives the page a way to spend on *personal* content, which is the clever part.

### 5.1 Thought Leader Ads — the key 2026 lever
The page can **sponsor/promote posts authored by real people**, putting the brand's ad budget behind the high-trust, high-reach personal format:
- **Whose content:** employees' posts **and any member who is a 1st/2nd/3rd-degree+ connection** — expanded in 2026 beyond just employees (with the author's permission, surfaced via Partnerships in Campaign Manager).
- **What content:** member posts, **LinkedIn Events** tied to the page, and **Articles/Newsletters**.
- **Objectives/formats:** brand awareness or engagement; single-image, video, event, or article/newsletter ads. Event ads get a CTA button.
- **Why it matters:** it combines paid reach + personal-voice trust in one unit — the best of both worlds, and the direct answer to "the page can't reach anyone organically."

### 5.2 Other paid levers
- **Sponsored Content** — promote a proven-organic page or personal post to a targeted audience. Follower count shows on promoted posts and lifts CTR (pages >10k followers historically saw ~28% higher sponsored CTR than <1k), which is one reason follower growth still matters.
- **Follower Ads** — directly target ideal users to follow the page.
- **Newsletter promotion** — ~$500 typically yields ~300–500 new subscribers; pairs with the newsletter flywheel (§8).
- LinkedIn's broader ad ecosystem (BrandLink, etc.) exists but is beyond scope here.
- B2B LinkedIn ROAS has been strong (LinkedIn is now ~41% of B2B paid-media budgets), which is part of why organic was throttled — the two are designed to work together.

---

## 6. What content still works *from the page itself*

The page still needs to post (an inactive page reads as dead and hurts trust/recruiting). Optimize page posts for **saves, comments, and reshareability by employees**, not raw reach.

### 6.1 The content mix (avoid the self-promo trap)
Follow a value-weighted ratio — **5-3-2** (5 others' content / 3 your own relevant / 2 human/culture) or **4-1-1** (4 value / 1 curated / 1 promotional). Overt self-promotion collapses the little reach a page has.

**Page post archetypes that perform:**
- **Behind-the-scenes / culture / employee spotlights** — out-engage product announcements ~3–5x; most reshareable by the featured employee.
- **Thought leadership / frameworks / data breakdowns** — the save-driver; ideal as PDF documents.
- **Question / discussion posts** — posts that spark multi-threaded discussion get **~437% more views** regardless of format; questions are the cheapest way to earn the comment signal.
- **Milestones / awards / celebrations** — use LinkedIn's celebration animations; easy employee reshares.
- **Customer success / case studies** — credibility; anonymize where needed.
- **Curated industry commentary** — reposting relevant news *with the page's take* (adds value, shows the brand is engaged).

### 6.2 Craft rules
- **Custom images** get ~2x more comments than text-only page posts; **video ~1.75x** engagement over text; documents hold attention ~19% longer than link posts.
- **Tag genuinely** — feature employees, partners, or thought leaders who are actually relevant. Posts mentioning industry leaders can get ~35% more shares. **Never mass-tag** — penalized and brand-damaging.
- **Ask the page to reply** to every comment (page interaction is a ranking input).
- All the hook/length/whitespace/anti-AI rules from **[P§4, P§5, P§11]** apply. Brand voice ≠ corporate stiffness — the anti-AI structural tells (uniform sentence length, hedging, vagueness, no POV) are if anything *more* common in company copy and must be engineered out.
- **Links go in the first comment**, never the body (~60% reach penalty) — same as personal **[P§1.4]**. The exception is measurement: link posts are the only format that enables clean click-attribution (they get the highest *click rate* even though the lowest reach), so use a link post deliberately when the goal is tracked off-platform traffic, not reach.

---

## 7. Format hierarchy for pages

Consistent ranking across page-focused studies (Richard van der Blom / Dataslayer / DSMN8), with the usual caveat that absolute numbers vary by source:

| Format | Signal | Notes |
|---|---|---|
| **Document / PDF "carousel"** | Highest engagement + highest CTR (cited 6.6% avg up to 40.5%; ~5x image CTR, ~10x link CTR). Best dwell/save. | Since LinkedIn removed *native* carousel uploads (Dec 2023), multi-page **PDFs are the workaround** and now the dominant page format. 6–10 "slides," 1080×1350 **[P§5]**. |
| **Native video (<90s, captioned)** | ~5.6% engagement; video watched ~36% more YoY; runs partly on the separate interest-based video feed. | Under 30s for cold/awareness (higher completion); vertical/square. |
| **Custom image** | ~2x comments vs text; solid. | Portrait takes most feed space. |
| **Text-only** | ~2% engagement — but note DSMN8's advocacy data shows text gets the *highest impressions per post* in employee hands. Lowest production cost. | Good for questions/POV; strongest when reshared by people. |
| **Poll** | High raw reach, weak conversation **[P§2]**. | Use sparingly. |
| **External link in body** | **Worst (~60% reach cut)** — but highest click rate + only attributable format. | Link in comment for reach; link post only when tracking clicks is the goal. |

**Off-feed surfaces (bypass the algorithm entirely):** Newsletters and Articles (§8) — the most reliable page-origin distribution that exists.

---

## 8. Follower growth + the feed-bypassing channels

### 8.1 The follower-growth playbook
- **Invite connections (fastest organic lever):** page admins/employees can invite up to **250 connections per month** each to follow the page. Personalized *video* invites convert better. With a team, this compounds fast.
- **The 150-follower threshold (critical early milestone):** once a page passes ~**150 followers**, LinkedIn starts **recommending it to non-followers** in search and suggestions — cited as accelerating growth up to ~9x. Get across it deliberately and early (invites + newsletter + employee follows).
- **Newsletters auto-follow:** every newsletter subscriber **automatically follows the page**, and LinkedIn auto-invites new followers to subscribe — a self-reinforcing loop.
- **Premium Company Pages** add tools like inviting followers of a *similar* page.
- **Off-platform:** follow-CTA on the website (header/footer), email signatures, newsletters, press releases, event collateral; promote across other social. Custom URL for shareability.
- **Company reps engaging** (commenting, replying by name, @mentioning engagers) drives ~86% more page engagement (Sprout) and expands reach.
- Follower count is not vanity here: it lifts sponsored CTR and perceived credibility (§5.2), and more followers = more networks to compound into.

### 8.2 Newsletters (the strongest page-origin channel)
Newsletters sidestep the ~1.6% feed problem entirely with a **triple-notification advantage**: every edition sends an **email + push + in-app notification** to all subscribers (vs. 5–7% feed reach). Specifics:
- **Google-indexed** (organic/AI-search discoverability), up to ~110k–125k characters, one edition per 24h, video covers supported, analytics now include **email sends + open rate**, and **sponsored newsletter** promotion exists.
- Company newsletters average **~40% open rates**; launches can be explosive (Zoom saw ~10% of followers subscribe in 24h; Business Insider ~820k subs in 24h — first edition auto-reaches all connections/followers).
- **But individual/exec-authored newsletters generally outperform company-page newsletters** — consider a founder- or expert-authored newsletter (or both). Lead with best insight (not "welcome!"), 800–1,500 words, scannable, weekly if sustainable, mid-week 8–10am/lunch.
- Repurpose each edition into feed posts, carousels, and video for 3–5x content ROI.

### 8.3 Events & LinkedIn Live
LinkedIn Events + Live (now supported via Zoom) drive real-time engagement, notifications, and follower growth, and Event posts are promotable via Thought Leader Ads (§5.1). Good for webinars, launches, AMAs, panels — positions the brand and captures registrations.

---

## 9. Posting time & cadence for pages

Timing geography and windows are identical to **[P§8]** (Tue–Thu, ~9–11am audience-local baseline; beat-the-crowd 7–8am; evening/5–7pm for video; anchor to the *audience's* timezone with US/UK 8am, India 9am, EU 7am). Pages skew B2B/professional, so the mid-week mid-morning window is especially apt.

**Page-specific cadence:**
- **3–5 posts/week** is the consensus sweet spot (some say 2–3). **Daily** only for large pages (100k+ followers) with the content depth to sustain it. **Weekly posters get ~5x more engagement than monthly.**
- **Never post 2+ times in 24h** — page posts cannibalize each other in followers' feeds even more than personal (smaller reach to split). One valuable post beats five forgettable ones; the 2026 quality gate actively penalizes low-value "just staying active" posts.
- **First-60-minutes team coordination** matters more for pages than for people (§1) — bake the Slack-alert + genuine-early-comment step into the workflow.

---

## 10. Metrics that matter for pages

Stop tracking likes/impressions in isolation — they don't predict business outcomes and correlate weakly with the algorithm's real priorities. Track:

- **Saves + sends/shares** — the signals the 2026 algorithm rewards most **[P§1.3]**.
- **Follower growth by seniority/role/industry/location** (Pages Analytics Suite 2025 update surfaces follower growth by role seniority) — are you attracting the *right* people?
- **Visitor trend** (spikes reveal what content or external driver worked).
- **Engagement rate** = (reactions + comments + shares + saves) / impressions; benchmark ~6.6% for documents, the highest format.
- **Substantive-comment count + conversation completion rate** (how many comments get replies and become threads).
- **Content resonance / topic authority** — weighting engagement by how relevant commenters are to your target accounts; visibility within your core expertise.
- **Profile-to-content alignment** — do people who engage match who visits the page?
- **Attributed leads / pipeline** (via link-post clicks, Lead Gen Forms in paid, and CRM matching).
- **Advocacy metrics** — participation rate (% of employees sharing), employee-driven reach and clicks, which advocates and content types drive results.
- **Note:** LinkedIn moved *advanced* page analytics behind **Premium Company Pages** in late 2025; third-party tools (Shield, Dataslayer, etc.) fill gaps and enable format/timing dashboards.

---

## 11. Everything that carries over from the personal spec

Don't re-derive these — they're identical for page and personal content:
- **[P§1.3]** signal hierarchy (saves > sends > substantive comments > dwell > shares > likes).
- **[P§1.4]** penalties (engagement-bait, external links in body, unrelated media, recycled posts, pods/automation, templated-AI phrasing, 2+ posts/day).
- **[P§4]** hook mechanics (≤210 chars, 3 mobile lines, generate 3 keep 1, specificity beats adjectives).
- **[P§5]** length + whitespace + formatting (1,300–2,000 char text, 6–10 slide PDFs, ≤90s video, 3–5 niche hashtags plain-text).
- **[P§6]** CTA design (save/send/specific-question/soft-DM; never "thoughts?" or engagement-bait).
- **[P§9]** first-90-minutes playbook (even more critical for pages).
- **[P§11]** the anti-AI style guide — **especially relevant for brand copy**, which defaults to the exact tells (uniform rhythm, hedging, vagueness, no POV, corporate throat-clearing). Company voice must still read as written by a specific human with a specific point of view.

---

## 12. Wiring company-page mode into the agent

How the runtime variables + this knowledge should drive generation when the target is a company page:

### 12.1 The core behavioral shift
When `target = company page`, the agent should **not** produce a single isolated post. It should produce a **distribution package**:
1. **Page post** — brand voice, correct archetype (§6.1), format from §7, all **[P§4/5/11]** craft rules, link routed to comment 1.
2. **Employee/exec reshare variants** — one per named advocate the app knows about, each in that person's voice/seniority/angle, each genuinely distinct (mass-identical is penalized §4.2), each anti-AI-checked **[P§11]**.
3. **Story-prompt mode** — if given a raw one-line answer from an employee, expand it into a finished post *in their voice*.
4. **A first-hour coordination checklist** — who posts when, and a nudge for genuine early comments (§4.3, §9).

### 12.2 Variable → lever mapping (page-specific additions to [P§12])
| Variable | Drives… |
|---|---|
| **Company size** | Services Page eligibility (≤500 employees §3.2); cadence ceiling; how many advocate-variants to generate |
| **# / named advocates** | How many reshare variants to produce and in whose voices (§4.4) |
| **Content asset** (launch / data / milestone / culture) | Page archetype (§6.1) + which advocacy angle each employee takes |
| **Goal** (awareness / leads / recruiting / trust) | Content mix weighting (5-3-2 vs 4-1-1), whether to favor documents (saves), questions (comments), link posts (attribution), or newsletters (owned audience) |
| **Budget flag** | Whether to recommend Thought Leader Ads on the exec/employee variant vs. purely organic (§5) |
| **Geography / industry / language** | Timezone anchor + cadence + vocabulary **[P§8, P§12]** |

### 12.3 Recommended pipeline (per asset)
1. **Intake:** asset + goal + advocate roster + brand voice profile.
2. **Choose page archetype + format** (§6.1, §7); default to **PDF document** for value content, **behind-the-scenes/spotlight** for culture, **question** for cheap engagement.
3. **Draft the page post** in brand voice with **[P§4/5/11]** craft; link → comment 1.
4. **Generate N advocate variants** — distinct voice/angle each, anti-AI-checked, none identical.
5. **If budget flagged:** recommend the single best variant for a **Thought Leader Ad** and draft its ad intro.
6. **Recommend post time** per audience geo/industry **[P§8]** + the 3–5/week cadence; never schedule 2 page posts in 24h.
7. **Emit the coordination + first-hour checklist** (§9) and, periodically, prompt for a **newsletter** edition (§8.2) to build owned audience.

### 12.4 What to A/B and learn per page
Track saves/sends, substantive comments, follower growth *by target persona*, advocacy participation rate, and attributed leads — not raw likes/impressions (§10). Learn each page's best archetype, best day/hour, and which advocates/voices drive results, then double down.

---

## 13. Quick-reference cheat sheet (company pages)

- **Page = infrastructure, not a channel.** Reach is down 60–66%; pages hit ~1.6% of followers; identical content gets ~2.75–5x more from a person.
- **The engine is people:** exec/founder posts (~4x page engagement) + broad employee advocacy (561% more reach, 8x engagement, ~2.5x conversion). Only ~3% share today = huge upside.
- **Advocacy fails when employees are treated as channels.** Give story prompts + voice, never copy-paste. Never mass-identical reshares.
- **Thought Leader Ads = the killer paid lever:** put page budget behind employee/member *personal* posts, events, and newsletters.
- **Page content:** value-weighted (5-3-2 / 4-1-1); behind-the-scenes & spotlights out-engage announcements 3–5x; question posts +437% views; documents/PDFs win engagement + saves; video ~1.75x text; custom image 2x comments; links in comment 1.
- **Format order:** PDF document > native video (<90s) > custom image > text > poll > (link-in-body = worst but only attributable).
- **Follower growth:** 250 invites/employee/month; cross the **150-follower threshold** to unlock recommendations (~9x); newsletters auto-follow; website/email CTAs; custom URL.
- **Newsletters bypass the feed** (email+push+in-app, ~40% open, Google-indexed) — but exec-authored often beats page-authored.
- **Page SEO:** front-load keywords in tagline (Google shows ~156 chars), fill Specialties + About + industry, custom URL = brand name, consistent NAP, complete page = +30–63% visibility, verify the page. Optimize for Google + AI-search, not just LinkedIn.
- **Cadence:** 3–5/week (daily only for 100k+); weekly > monthly by 5x; never 2 in 24h; coordinate genuine early comments in the first 60 min.
- **Metrics:** saves/sends, follower growth by persona, substantive comments, conversation completion, advocacy participation, attributed leads — not likes/impressions. (Advanced analytics now need Premium pages.)
- **Everything craft-level carries over from the personal spec** [P§4/5/6/9/11]; brand voice must still read as a specific human with a real POV.

---

## 14. The honest bottom line

A company page will not "go viral 7 times out of 10" on organic page posts — the platform is built to prevent exactly that. What a well-run brand *can* do in 2026 is compound: a properly optimized page that wins search and trust, a genuine advocacy engine where employees and execs carry the message through their own networks in their own voices, and paid Thought Leader Ads that put money behind the personal content that actually travels. For your agent, the winning feature isn't a better corporate caption generator — it's the machine that turns one brand message into a coordinated, voice-varied, human-sounding distribution package across the page and its people.

---

*Compiled from 2026 sources including LinkedIn's own Pages/Ads documentation, Richard van der Blom's Algorithm Insights, DSMN8's 110k-post and 500k-post employee-advocacy studies, Refine Labs, Sprout Social, Dataslayer, and multiple 2026 practitioner analyses. Single-vendor statistics are directional; re-verify quarterly as LinkedIn continues shipping page- and ads-relevant changes.*
