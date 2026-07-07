# LinkedIn Viral Post Engine — Research & System Spec (2026)

Built to be wired into an AI writing agent where the 13 user-inputs (persona, niche, audience, geography, language, "viral" bar, primary metric, input mode, voice, format, etc.) are **runtime variables**. This document is the fixed knowledge layer; your app supplies the variables.

---

## 0. Read this first — the honest expectation setting

Every large 2026 dataset converges on the same uncomfortable truth:

- **Organic reach is down ~50% year-over-year.** LinkedIn deliberately engineered this. Its own product team says the goal is *fewer but more relevant* impressions, pushing brands toward paid for broad reach.
- **Timing and format are tiebreakers, not magic.** Multiple studies (Buffer 4.8M posts, MagicPost 2.6M posts) state plainly: a strong post at an average time beats a weak post at the perfect time. Timing tips the odds ~10–20%; it does not rescue weak content.
- **"7 of 10 posts go viral" is not a deliverable any system can guarantee.** Virality is a probability you *raise*, not a switch you flip. What a well-built agent can realistically do: lift the *median* post from ~500 to several-thousand impressions, and materially increase the *rate* at which posts break out — by nailing hook + format + first-90-minutes mechanics + genuine specificity every time. Frame this to your users as "engineered odds," not a guarantee, or you will set them up to churn.

**What actually moves the hit-rate (in priority order):**
1. Hook quality (decides ~80% of whether the post is even read)
2. Format choice matched to goal (carousels/polls structurally out-reach text)
3. First-60-to-90-minute engagement velocity (decides ~70% of total reach)
4. Genuine specificity + a real point of view (this is also what keeps it from reading as AI)
5. Posting time + consistency
6. Profile/topic authority (the algorithm now reads the author, not just the post)

**Source-quality note:** Much of the public writing on this is from marketing-tool blogs with self-interested claims, and their numbers conflict (carousel lift is variously cited as "1.39x," "4x," and "596%"). Where possible this spec leans on the more credible primary-ish sources: LinkedIn's **March 2026 engineering blog** (the 360Brew / GRMIS architecture), **AuthoredUp's 3M-post 2026 benchmark**, **Buffer's 4.8M-post** and **Sprout's ~2B-engagement** timing studies, and **MagicPost's 2.6M-post** timing study. Treat single-vendor stats as directional, not gospel. Re-verify quarterly — LinkedIn shipped algorithm changes in late 2025, March 2026, and April 2026.

---

## 1. How the 2026 LinkedIn system actually works (the foundation)

### 1.1 The ranking brain: 360Brew
In late 2025 / early 2026 LinkedIn replaced its old **five separate retrieval pipelines** with a single **~150-billion-parameter foundation model ("360Brew")** that now handles feed ranking, search, job recs, and connection suggestions through one unified system. Practical implications:

- **It ranks by *meaning*, not keyword overlap.** A dual-encoder model turns both users and posts into semantic embeddings and matches on intent. Hashtag/keyword gaming is largely dead for *feed distribution* (see §10 for where exact-match still matters — recruiter search).
- **The author is now a ranking input.** 360Brew reads the poster's headline, About, experience, and posting history as a *credibility/topic-authority signal* before deciding distribution. **Topic consistency beats network size.** An account that posts on one clear domain for 4–6 weeks gets amplified on that domain; an account that posts scattershot never builds the signal.
- **It runs fast enough to react to real-time behavior**, which is why the first-90-minutes window is decisive.

### 1.2 The three gates every post passes through
1. **Quality classification (0–60 min, before humans see it).** Post is labeled spam / low-quality / high-quality. **Content that looks like templated AI output, engagement-bait, or spam patterns gets throttled *here* and never reaches a real test audience.** This is why "don't sound like AI" (§11) is not cosmetic — it's survival at gate one.
2. **Small-audience velocity test (the "golden hour," ~60–90 min).** Shown to ~5–10% of your network. The algorithm watches engagement *velocity* and *dwell time*. **~70% of a post's total reach is decided in this window.**
3. **Expanded distribution.** Strong signals → pushed to 2nd/3rd-degree connections and interest-matched strangers. High-relevance posts can **resurface for days or weeks**, and older strong posts can re-enter feeds as user interests shift.

### 1.3 The signal hierarchy — what to optimize for (2026 order)
Not all engagement is equal. Current weighting, strongest first:

1. **Saves** — now the single strongest distribution + longevity signal. A save says "lasting reference value." Design posts to be *save-worthy* and *ask* for the save.
2. **Sends / shares-to-DM** — "I thought of a specific person" is a very high-value signal.
3. **Comments (substantive)** — weighted **~8–15x more than likes**. A 15+ word comment that adds to the topic counts far more than "Great post!" Reshares *with added commentary* count highest of all.
4. **Dwell time** — how long the reader stays (scroll depth, viewport time, whether they hit "see more"). **30+ seconds signals high value.** High likes + low dwell = engagement-bait, and gets penalized.
5. **Shares (plain reshare, no comment)** — modest.
6. **Reactions/likes** — weakest; passive.

**The velocity rule:** it's not just *how much* engagement but *how fast*. Comments in the first 30–90 min are the trigger for reach expansion. **Replying to every comment within the first ~2 hours generates ~30% more lifetime engagement.** Build this into the product as a nudge: "post now, then stay for 90 minutes to reply."

### 1.4 What the 2026 algorithm actively penalizes
Bake these as hard constraints in the agent:
- **Engagement-bait prompts** ("Comment 'YES' below," "Like if you agree," follow-for-follow). Now actively *detected*, not just discouraged.
- **External links in the post body.** Outbound links tank reach (LinkedIn wants users to stay). → Put links in the **first comment** or the profile "Featured" section.
- **Unrelated media** (e.g., a video stapled to text that has nothing to do with it).
- **Recycled/reposted content** with no genuinely new insight.
- **Third-party comment-automation / engagement pods** (except tiny, genuinely-relevant pods) — detected and discounted.
- **Templated AI phrasing** — throttled at the quality gate.
- **Posting 2+ times in 24h** — the second post cannibalizes the first; most sources say don't.

---

## 2. Format hierarchy — which post *types* out-reach which

From AuthoredUp's 2026 benchmark (3M posts) plus corroborating studies. Numbers differ by source; the **ranking** is what's stable:

| Format | Reach / engagement signal | Best for |
|---|---|---|
| **Document carousel (PDF)** | Highest combined reach + engagement (AuthoredUp ~1.39x reach, 1.30x engagement; other studies claim far higher). Maximizes dwell (people swipe). | How-to, frameworks, data breakdowns, listicles, story arcs. The workhorse. |
| **Polls** | Highest *raw reach* multiplier, but weak on real conversation. | Fast reach spikes, market-sensing, low-effort engagement. Use sparingly — overuse reads as lazy. |
| **Native single image** | Solid — BUT single images now **underperform text by ~30%** in 2026 (a reversal from 2024). Portrait 1080×1350 takes most feed space. | A strong visual + short punchy text. |
| **Native short video (<90s, captioned, vertical/square)** | Growing fast; the vertical-video feed runs on a *separate, TikTok-style interest algorithm* that can reach beyond your network. Judged on completion rate → keep it short. | Face-to-camera takes, demos, hooks that need tone/energy. |
| **Text-only** | Baseline. Still highly viable for opinion/story; lower ceiling than carousels but lowest production cost and fastest to make. | Contrarian takes, micro-stories, observations, questions. |
| **Text + external link in body** | **Worst.** Actively suppressed. | Never. Link goes in comment 1. |

**Off-feed, algorithm-independent surfaces worth generating for:**
- **Newsletters** — every edition triggers a push notification + email to all subscribers, bypassing the feed entirely. Best long-term distribution moat.
- **Native articles (500–2,000 words)** — indexed by Google in 24–48h (feed posts are *not* indexed), permanent, and account for a large share of AI-search citations (see §10.4).

**Agent rule:** map the user's chosen `format` variable to this table, and when they pick "surprise me," default to **carousel for value/teaching content** and **text for opinion/story content**, because those have the best effort-to-reach ratio.

---

## 3. The 5–6 core post architectures (the heart of it)

These are the repeatable skeletons. Each is written as: **when to use → structure → hook style → CTA style → length target.** The agent should pick the architecture from the user's `goal` + `input type`, then fill the skeleton with their material.

A meta-pattern sits under most of them. In one analysis of 1,200+ posts that crossed 10k impressions, ~68% followed:
**Hook (line 1–2) → Context/struggle (3–5) → The shift/turning point (6–8) → Takeaway/payoff (9–15) → CTA (final).** Use it as the default rhythm.

---

### Architecture 1 — The Story→Lesson (narrative)
**When:** personal experience, career moment, failure, client win. Highest *relatability*, best for follower growth + authority.
**Structure:**
1. **Hook:** drop the reader mid-scene or mid-emotion. "My biggest sale started with a 'no.'" / "I got rejected from 47 interviews last year."
2. **Conflict:** the struggle, the obstacle, the stakes. Specific, concrete, a little vulnerable.
3. **Turning point:** the realization / the one thing that changed.
4. **Takeaway:** one universal, portable lesson.
5. **CTA:** a question that invites *their* parallel story.
**Hook style:** vulnerable, counterintuitive, or open-loop.
**CTA style:** "What's the toughest 'no' that turned into a yes for you?"
**Length:** 900–1,600 characters, heavy white space, short lines.

### Architecture 2 — The How-To / Tactical Breakdown
**When:** teaching a process; "I did X, got Y, here's exactly how." Highest *save* rate → strongest distribution signal. Ideal as a **carousel**.
**Structure:**
1. **Hook:** name the pain or the desirable outcome. "Struggling to get replies to cold emails? Here's a 3-step fix."
2. **Promise:** what they'll be able to do after reading.
3. **Steps:** numbered, action-first. One idea per step/slide.
4. **The "why":** one line of reasoning under each step (this is what separates expert from generic).
5. **CTA:** "Save this for your next [X]" + a soft follow prompt.
**Hook style:** pain-point + specific promise, or "specific number" ("The 4 things that changed everything").
**CTA style:** save-focused ("Bookmark this — you'll need it next time you [X]").
**Length:** text 1,200–2,000 chars; carousel 6–10 slides.

### Architecture 3 — The Contrarian / Unpopular Opinion
**When:** you have a defensible take against conventional wisdom. Best *comment* driver → the algorithm loves debate.
**Structure:**
1. **Hook:** the stance, bluntly. "Unpopular opinion: [claim against the consensus]." / "Stop writing longer posts. Here's why."
2. **Steelman the other side** briefly (shows you're not just ragebaiting).
3. **Your argument:** 2–3 concrete reasons, ideally with a data point or lived example.
4. **Concede the nuance / where it doesn't apply** (earns credibility, pre-empts pile-ons).
5. **CTA:** invite genuine disagreement. "Tell me where I'm wrong."
**Hook style:** contrarian claim.
**CTA style:** "Am I missing something? Push back in the comments."
**Length:** 800–1,500 chars.
**Guardrail:** contrarian ≠ inflammatory or bad-faith. The take must be *arguable and honestly held*, or it reads as bait (and gets flagged).

### Architecture 4 — The Data / Insight Drop
**When:** you have a surprising stat, a result, or original research. Builds authority + gets saved. Great as **carousel** or text.
**Structure:**
1. **Hook:** lead with the single most surprising number. "78% of marketers are cutting ad spend. Here's where it's going instead."
2. **Context:** what the number means and why it's counterintuitive.
3. **Breakdown:** 2–4 supporting points / findings.
4. **Implication:** what the reader should *do* with this.
5. **CTA:** "Which of these surprised you most?" or offer the full data (link in comment).
**Hook style:** specific number / data.
**CTA style:** specific question tied to the data.
**Length:** text 1,000–1,800 chars; carousel 6–10 slides with a methodology slide for trust.

### Architecture 5 — The Before/After Case Study
**When:** demonstrating results (yours or an anonymized client's). Best for *lead-gen* / consultative credibility.
**Structure:**
1. **Hook:** the contrast. "Before: [painful state]. After: [measurable result]."
2. **The situation:** the starting problem, concretely.
3. **What changed:** the 3–4 specific moves. Show real artifacts (dashboard, workflow) where possible.
4. **The universal lesson:** so it's useful even to non-buyers.
5. **Soft CTA:** consultative, not salesy. "If you want to see how this maps to your team, drop a comment or DM."
**Hook style:** unexpected comparison / before-after.
**CTA style:** soft, DM-or-comment (never "Buy now").
**Length:** 1,000–1,800 chars.
**Rule:** follow a **4-1-1 cadence** across the user's calendar — for every 1 promotional post, 1 curated/shared post and 4 pure-value posts — or the account reads as salesy and reach collapses.

### Architecture 6 — The Observation / Question (community + algorithm fuel)
**When:** light-lift days, sensing the room, sparking conversation. Cheapest to produce, strong *comment* velocity.
**Structure (two flavors):**
- *Observation:* "I noticed something about [X]..." → the pattern you spotted → why it matters → open question.
- *Question:* a genuinely open, specific question that your ideal audience has a stake in. (Not a poll-bait yes/no.)
**Hook style:** curiosity / thoughtful observation.
**CTA style:** the question *is* the post; keep it genuinely open.
**Length:** 300–900 chars. Short is fine here.
**Guardrail:** must be a *real* question you'd want answered, not "Agree? 👇" — that trips the engagement-bait penalty.

---

### 3.1 A working weekly mix (default the agent can suggest)
The single most common mistake is rotating through all formats "to see what sticks." **360Brew needs 4–6 weeks of consistent topical signaling to learn what to amplify.** Pick ~3 architectures and stay in one topic lane. A solid B2B default:
- **Mon/Tue:** How-To or Data (save-driver, carousel)
- **Wed:** Story→Lesson (authority + relatability)
- **Thu:** Contrarian or Observation (comment-driver)
- **1x/wk:** Before/After (pipeline), obeying 4-1-1.

---

## 4. Hooks — the highest-leverage 210 characters

### 4.1 The hard mechanics
- **The "See more" cutoff ≈ 210 characters.** Everything before it is your entire pitch to earn the click. Everything after is invisible until they tap.
- **Mobile is stricter:** ~3 lines show before the cutoff (over half of usage is mobile). Write the hook to work at ~3 short lines.
- **The first two lines determine ~80% of whether the post is read.** This is where the agent should spend the most compute.
- **Best hooks are under ~200 characters** and do one of four jobs: create tension / a knowledge gap, speak to one specific person, make a surprising/counterintuitive claim, or open a story mid-scene.

### 4.2 The five hook families (generate 3, keep 1)
The agent should generate **3 hook candidates per post** across these families, then select the one that best matches the *actual payoff* (over-promising tanks the saves-to-impression ratio, which the 2026 algorithm tracks):

1. **Curiosity / knowledge-gap** — "Nobody told me this when I started. It cost me 18 months."
2. **Contrarian** — "Stop writing longer posts. Here's what won in my last 30 days of data."
3. **Data / specific-number** — "73% of my inbound came from comments, not posts."
4. **Pain-point confession (vulnerable)** — "I sent 200 connection requests last month. 4 replied."
5. **Unexpected comparison / before-after** — "Before: 12 views. After one change: 40,000."

### 4.3 Hook construction rules for the agent
- **Specificity beats adjectives.** "47 interviews" > "many interviews." "$0 to $4k MRR in 60 days" > "grew revenue fast." Concrete numbers are both a hook amplifier *and* an anti-AI tell (see §11).
- **Open a loop, don't close it.** The hook should make finishing the post feel necessary.
- **No context-setting throat-clearing.** Ban openers like "I want to share something about…" / "Today I'm going to talk about…" — the fastest way to get scrolled past.
- **One idea in the hook.** Two competing ideas = no click.

---

## 5. Length, structure & formatting specs

### 5.1 Length targets (2026)
- **Text posts:** **1,300–2,000 characters** is the current sweet spot — enough to earn dwell time, short enough to hold. Short opinion/observation posts (300–900) also work when punchy.
- **Hook:** ≤210 characters (mobile: works at ~3 lines).
- **Carousels:** **6–10 slides** (fewer than 5 feels not worth the swipe; more than 12 causes drop-off before the CTA slide). Portrait **1080×1350**. One idea per slide.
- **Video:** **under 90 seconds**, captioned, vertical/square (judged on completion rate).
- **Articles/newsletters:** 500–2,000 words (long-form, indexed, evergreen).

### 5.2 Formatting for dwell time and scannability
- **One idea per paragraph.** Double line breaks between them. Walls of text get scrolled past regardless of quality — white space is a dwell-time tool.
- **Vary line length deliberately** (short. then longer. then a one-word line for punch). This is both good rhythm *and* the antidote to the uniform-sentence-length AI tell.
- **Bold sparingly** — no more than ~20–30% of the post, only for genuine anchors. LinkedIn's composer has no native bold; creators use Unicode "bold" characters. **Caveat:** keep any keywords you want *searchable* in **plain text**, because LinkedIn's search index may not read Unicode glyphs the same way (also an accessibility problem for screen readers — a real downside to weigh).
- **Emoji:** functional, minimal, as visual bullets or accents — not decoration. Overuse (emoji-bulleted lists especially) reads as AI/marketing spam.
- **Hashtags:** **3–5 max**, specific/niche over broad. They're now weak metadata for categorization, not discovery levers. Stuffing 15–20 confuses the topic classifier and signals amateur.

---

## 6. CTAs — engineered for the 2026 signal hierarchy

Because **saves > sends > substantive comments** now outrank likes, CTAs should be built to trigger those, not vanity reactions.

**Do:**
- **Save-focused:** "Save this for the next time you [specific situation]." (Directly targets the #1 signal.)
- **Send-focused:** "Send this to someone on your team who's [dealing with X]." (Targets the #2 signal.)
- **Specific open question:** tied to the post's exact content, answerable in one comment. "What's the one metric you stopped tracking?"
- **Soft consultative (for lead-gen):** "If this maps to your situation, comment or DM 'X'." (No hard sell.)

**Don't:**
- Vague: "Let me know your thoughts" / "Thoughts?" — too easy to scroll past, near-zero conversion.
- Engagement-bait: "Comment YES," "Like if you agree," "Follow for more" as the *primary* ask — penalized. (A *subtle* "follow for more on [topic]" on a carousel slide is fine; as the main CTA it's bait.)
- More than one ask. One CTA per post.

**Pairing rule:** hook and CTA are a matched pair. A strong hook with no CTA wastes the attention it earned; a strong CTA behind a weak hook never gets seen. The agent should generate them together and check they're consistent with the same core promise.

---

## 7. Relatability & the psychology layer

What makes posts *feel* human and shareable (and, not coincidentally, what defeats AI-detection):

- **Specificity is the whole game.** Named tools, real numbers, exact timeframes, a concrete moment. "Vagueness is an AI tell; specificity is a human tell." "Our Tuesday standup ran 90 minutes until we killed the status round" beats "we improved our meetings."
- **Vulnerability is rare on LinkedIn, so it stands out.** Failures, rejections, the messy middle. People connect with the struggle more than the trophy. (Guardrail: real and proportionate, not manufactured trauma-dumping — audiences now smell "vulnerability theater.")
- **Open loops + earned payoff.** Tension in the hook, genuine resolution by the end. If the payoff underdelivers vs. the hook, saves crater.
- **One clear point of view.** Hedged, both-sides posts read as filler (and as AI). Take a position; then add the nuance. Position first, caveats second.
- **Insider feeling.** "Here's what nobody tells you about [X]" works because it makes the reader feel let-in — but the *content* must actually be non-obvious, or it backfires.
- **Emotional arc.** Frustration → triumph, confusion → clarity, skepticism → conviction. A felt shift is more memorable than a flat list.

---

## 8. Posting-time engine (geography- and audience-aware)

Timing is a **tiebreaker that tips the odds**, most powerfully by getting your post in front of a waking audience *before the feed fills up*. Build it as **layers**, since your users' audiences span timezones.

### 8.1 Layer 1 — The baseline window
Consensus across four+ studies (Buffer, Sprout, Hootsuite, SocialPilot; 8M+ posts): **Tuesday–Thursday** is the strongest window. **Wednesday** is the most consistently high day; **Tuesday** wins several "best day for reach" rankings. **Weekends are weak** (professional audience logs off).

Two credible schools on the *hour*, and the agent should expose both:
- **Classic "mid-day" school** (Buffer/Sprout): **Tue–Thu, ~10am–12pm** local, with a secondary **1–3pm** bump. A **2026 shift toward late afternoon/evening (3–5pm, and 5–7pm for video)** is emerging as usage patterns drift toward TikTok/IG-style evening scrolling.
- **"Beat the crowd" school** (MagicPost 2.6M posts): the crowd all posts at the *start of the workday*, so publish **~1 hour earlier** to reach the same waking audience with a fraction of the competition. Best slots: **Mon–Wed, 7–9am local.**

**Reconciliation for the agent:** default to **Tue–Thu, ~9–11am in the audience's timezone**, which sits inside both schools. Offer "beat-the-crowd early (7–8am)" and "evening (5–7pm, esp. video)" as A/B alternatives, and let the app converge on the user's real analytics after ~30 days.

### 8.2 Layer 2 — The geography modifier (anchor to the *audience's* timezone, not the user's)
The workday-start peak, by market (from MagicPost's local-time data). **Post ~1 hour before these to beat the crowd:**

| Audience market | Workday-start peak (local) | Suggested post time (beat-the-crowd) |
|---|---|---|
| **US / UK** | 9am | **8am** |
| **India** | 10am | **9am** |
| **France (and much of continental EU)** | 8am | **7am** |

- **Global/multi-timezone audiences:** the "straddle" trick — e.g. **Tuesday ~4pm CET** catches EU end-of-day scrollers *and* the US morning feed (~10–11am ET) in one post.
- If ≥60% of a user's followers sit in one country/timezone (readable in LinkedIn Analytics → Followers), anchor everything to *that* market's morning.

### 8.3 Layer 3 — The format modifier
- **Carousels:** need uninterrupted swipe time → **12–2pm (lunch)** and **4–6pm (wind-down)**. Avoid before 8am (nobody swipes during the morning rush).
- **Video:** needs dwell → **12–2pm** and **5–7pm** (post-work). Worst in early morning.
- **Text/opinion:** the early-morning "beat-the-crowd" window works best.

### 8.4 Layer 4 — The industry modifier (from Sprout's 307k-profile data)
Baselines shift by audience profession — expose these as presets:
- **Finance:** earlier start (market-open habits), then LinkedIn late-morning.
- **Consulting / professional services:** **8–10am Tue–Thu**, before client calls.
- **Government:** **10am–3pm** only; near-zero after 4pm and on weekends.
- **Education:** lunch periods / between-class breaks (late-morning to early-afternoon).
- **Retail:** weaker Mondays (planning), stronger mid-week.
- These are *starting points*; the user's own analytics override them.

### 8.5 Frequency (there's genuine tension in the data — expose the tradeoff)
- **Consensus:** **3–5 posts/week** for growth, **1–2/week** for maintenance. Consistency > volume. **Do not post 2+ times in 24h** (cannibalization; the 2nd post is deprioritized).
- **The dissent:** Buffer's 4.8M-post data claims impressions-per-post *keep rising* at 6–10/week and even 11+/week (dramatic lifts). This likely reflects big, resourced accounts and survivorship — most creators can't sustain quality at that cadence, and quality is the real driver. **Agent default: 3–5/week, Tue–Thu weighted, one topic lane.** Only suggest higher volume if the user can demonstrably keep quality up.

---

## 9. The first-90-minutes playbook (operationalize the golden window)

Because ~70% of reach is decided here, the agent's job doesn't end at "generate the post." Ship these as product features / reminders:
1. **Publish inside the audience's window** (§8).
2. **Prime 2–3 substantive early comments** — genuinely, from the author or engaged peers who'll add real thoughts (not pods; not "great post"). Early *comment velocity* is the trigger.
3. **Author stays for ~90 minutes to reply to every comment** with substance and a follow-up question (drives ~30% more lifetime engagement and extends the distribution window).
4. **No editing the post in the first hour** (edits can reset/disturb early distribution on some accounts — low-confidence, but low-cost to avoid).
5. **Link (if any) goes in comment 1**, ideally pinned.

---

## 10. LinkedIn as a search/discovery engine — SEO, crawlers, AEO

LinkedIn in 2026 is best understood as a **trust-based search engine**, not just a feed. Three distinct discovery surfaces, each with different rules:

### 10.1 Feed distribution (semantic) — covered in §1
360Brew matches on *meaning*. Write clearly on one topic; the model infers relevance. Keyword stuffing does nothing here and can trip the quality gate.

### 10.2 On-platform search (recruiter/prospect search) — still partly exact-match
When someone searches LinkedIn for a role/skill/service, ranking factors are: **keyword relevance, profile completeness, connection proximity (1st > 2nd > 3rd degree), activity level, engagement signals.** Important nuances:
- **Profile search still leans exact-match** for skills and titles: a profile with the literal phrase "data engineer" outranks one with "data" and "engineer" scattered. So the **profile** should carry the audience's *exact* search vocabulary, even though the *feed* is semantic. (These two facts coexist — don't let the agent conflate them.)
- **Profile completeness is a binary gate:** incomplete profiles are deprioritized regardless of keywords. Fill every section, add a photo, get endorsements, add Featured media.
- **Skills matter disproportionately:** profiles with 5+ relevant skills are cited as far more discoverable (LinkedIn's own "5+ skills → many-x more recruiter contacts" claim).
- **Freshness:** update *something* every ~3 months; stale profiles fall in search.

### 10.3 Keyword placement (for the profile, which your agent may also generate)
- **7–15 well-chosen keywords**, primary term appearing **3–5 times across different sections** (headline, About-opening, experience titles, skills). **No stuffing** — LinkedIn deprioritizes unnatural repetition the way Google does.
- **Headline formula:** `[role/outcome] | [keyword], [keyword], [keyword]` (e.g. "B2B SaaS Content Strategist | LinkedIn SEO, Thought Leadership, Demand Gen") beats a vague "Helping businesses grow."
- **Services section** (for freelancers/consultants) is an under-used, indexed, searchable surface — use exact service names clients search.
- Mirror the **audience's vocabulary**, not internal jargon.

### 10.4 Google + AI-search (AEO — the new layer)
- **Feed posts are NOT indexed by Google.** **Native articles and newsletters ARE** (within 24–48h) — treat them as blog posts: article title = H1, subheads = H2s with secondary keywords, link out to the user's site and back.
- **Answer Engine Optimization:** LinkedIn is now among the **most-cited sources by AI search engines for professional queries**, and long-form native articles (500–2,000 words) drive a large share of those citations. Buyers increasingly get a *synthesized answer* rather than clicking ten links, so being *extractable by machines* matters: be specific, name concepts/frameworks consistently, and answer real questions directly. For any user whose goal is authority/inbound, the agent should periodically propose an **article** (not just feed posts) to capture this indexed, AI-citable surface.

---

## 11. The "doesn't read as AI" style guide (also a §1.2 survival requirement)

Two reasons this is non-negotiable: (a) LinkedIn's quality gate **throttles templated-AI phrasing before anyone sees it**, and (b) 2026 surveys report ~**82% of readers believe they can spot AI writing** — so it's a trust/credibility problem too. The durable fix is **structural**, not a word-swap: humanizer tools are losing the arms race (detectors like Turnitin now specifically flag humanizer output), and the real win is generating human-shaped text in the first place.

### 11.1 Structural tells to engineer *against* (these are evergreen — more important than any word list)
1. **Uniform sentence length / low burstiness.** Fix: deliberately vary — a 3-word sentence next to a 25-word one. Human writing is bursty.
2. **Template paragraphs** (topic sentence → explanation → example → wrap, repeating). Fix: break the pattern; let some paragraphs be a single blunt line.
3. **Hedging / both-sides framing** where a real person would commit. Fix: take the position, *then* add nuance.
4. **Triads everywhere** (groups of three adjectives/phrases for rhythm — "clear, concise, and compelling"). Fix: use two, or four, or one. Break the rule-of-three reflex.
5. **Transition scaffolding** ("Moreover," "Furthermore," "In conclusion," "On the other hand," "It's important to note"). Fix: thin them out or delete; let sentences carry their own weight.
6. **Vagueness / "high-level but empty" paragraphs** that sound smart but say nothing. Fix: every claim gets a concrete detail, number, or name. **This is the single biggest lever.**
7. **Absence of first person / lived experience.** Fix: write from "I," include a real moment only that person could have had.
8. **Too-perfect, contraction-free prose.** Fix: use contractions; start sentences with "And"/"But"; let it breathe like speech.

### 11.2 Word/phrase blocklist (the current-wave tells)
Word lists go stale as models shift, so treat this as a *starting* filter the agent re-tunes, not a fixed law. Currently high-signal:
- **Em-dashes** (—) as the connective habit. Use commas, parentheses, or just split the sentence. *(This is the user's explicit top ban.)*
- **"It's not just X, it's Y"** and **"It's not X, it's Y"** constructions.
- **"What nobody tells you" / "what no one is talking about"** (ironically now an overused *AI* signature, even though it's also a legit hook — use real insider content or drop it).
- Overused vocab: **delve, leverage, harness, unlock, unleash, navigate, tapestry, realm, landscape (as metaphor), robust, seamless, elevate, foster, testament, beacon, gamechanger, supercharge, dive in, embark.**
- Abstract-motion nouns as filler: **loop, signal, cascade, drift/drifting.**
- **"quiet/quietly"** as a modifier ("quietly changing the game").
- Closers: **"In conclusion," "Ultimately," "To summarize," "At the end of the day."**
- Corporate throat-clearing: **"In today's fast-paced world," "In the ever-evolving landscape of…"**
- Emoji-bulleted feature lists (✅✅✅) as a structural crutch.

### 11.3 The generation-time rule (build this into the agent, not a post-hoc filter)
The best anti-AI results come from **feeding the model real specifics up front** (from the user's `story/experience/background` variables), not from scrubbing a generic draft afterward. So:
- **Require a concrete input** — a real number, a named moment, a specific tool/result — before generating. If the user gives none, the agent should *ask one sharp question* to extract a specific, rather than inventing (invented specifics = fabrication risk + still reads as AI).
- **Generate in the user's voice** using their past posts / background variables, not a neutral house style.
- **Self-check pass:** after drafting, the agent runs its own §11.1/§11.2 checklist and rewrites offenders — but prioritizes *structural* fixes (burstiness, specificity, committed POV) over word-swaps.

---

## 12. Wiring it into the agent — mapping the 13 variables to the levers

How the runtime inputs should steer the fixed knowledge above:

| User variable | Drives… |
|---|---|
| **Persona** (founder / seller / job-seeker / creator / agency) | Architecture mix + CTA type (lead-gen soft-CTA vs. authority question vs. recruiter-facing) + profile-SEO vocabulary |
| **Niche / industry** | Topic lane (for the 4–6 week consistency signal) + industry posting-time preset (§8.4) + keyword vocabulary |
| **Target audience** (peers / buyers / recruiters) | Whether to optimize for feed-semantic reach, comment-debate, or exact-match profile search; tone |
| **Geography** | Timezone anchor + beat-the-crowd hour (§8.2) + cultural tone/language register |
| **Language** | Register, idiom, and which word-blocklist applies (the AI-tell list is English-centric; other languages need their own) |
| **"Viral" bar + primary metric** (reach / followers / DMs / comments) | Which signal to engineer for → which architecture + CTA (saves-CTA for reference value, question-CTA for comments, soft-CTA for DMs) |
| **Input mode** (topic / their story / ideate) | Whether the agent extracts a specific from the user (story mode) or must generate an angle (ideate mode) — and it should *ask for a concrete detail* rather than invent one |
| **Voice** (contrarian / warm / data / punchy) | Hook family default + architecture default + sentence rhythm |
| **Format** | §2 hierarchy + §5 length/structure specs + §8.3 format-timing |

### 12.1 Suggested agent pipeline (per post)
1. **Intake:** read variables; if `input=story/experience`, extract or request **one concrete specific** (number, moment, tool, result).
2. **Choose architecture** from `goal` + `input type` (§3).
3. **Choose format** from `format` (or default per §2/§3.1).
4. **Generate 3 hooks** across families (§4.2); select the one matching the true payoff; verify ≤210 chars and mobile-3-line.
5. **Draft body** in the chosen skeleton, in the user's voice, hitting the §5 length + white-space specs, with varied sentence length (anti-AI burstiness) and concrete specifics throughout.
6. **Generate the matched CTA** for the target signal (§6).
7. **Anti-AI self-check** (§11.1 structural first, then §11.2 words); rewrite offenders.
8. **Attach:** 3–5 niche hashtags in plain text; any link routed to "comment 1"; carousel slide count 6–10 if applicable.
9. **Recommend a post time** from the layered engine (§8) for the audience's geography/industry/format, plus one A/B alternative.
10. **Emit the first-90-min checklist** (§9) as an action reminder to the user.

### 12.2 What to A/B and learn per user (so the "fragile" default becomes tuned)
Have the app track, per post: "see more" click-through, **saves**, **sends**, substantive-comment count, and (for lead-gen) DMs — *not* raw impressions or likes. After ~4–6 weeks, converge each user onto their real best day/hour (LinkedIn Analytics → impressions-over-time spikes), their best-performing architecture, and their audience's true timezone. The category that produces the most *goal-metric* (e.g. qualified DMs), not the most likes, is that user's winner.

---

## 13. Quick-reference cheat sheet

- **First 60–90 min = ~70% of reach.** Post in-window, prime real early comments, author replies for 90 min.
- **Signal order:** saves > sends > substantive comments (~8–15x a like) > dwell (30s+) > shares > likes.
- **Hook:** ≤210 chars, works at 3 mobile lines, one idea, a specific number, an open loop. Decides ~80% of reads.
- **Length:** text 1,300–2,000 chars; carousel 6–10 slides @1080×1350; video <90s captioned.
- **Format ceiling:** carousel ≈ polls (reach) > image ≈ text > (link-in-body = suppressed). Single images now ~30% below text.
- **CTA:** save/send/specific-question/soft-DM. Never "thoughts?", never engagement-bait, one ask.
- **Links:** in comment 1, never the body. **Hashtags:** 3–5, niche, plain text.
- **Timing:** Tue–Thu, ~9–11am audience-local (or 7–8am beat-the-crowd; 5–7pm for video). Weekends weak. **3–5 posts/week**, never 2 in 24h.
- **Geo anchors:** US/UK post 8am, India 9am, EU 7am (one hour before the local workday peak).
- **Anti-AI:** vary sentence length, commit to a POV, replace vagueness with specifics, kill em-dashes and "it's not X, it's Y," write in first person. Specificity is the human tell.
- **Consistency:** one topic lane, 4–6 weeks, for 360Brew to learn what to amplify.
- **Author is a ranking input:** optimize the profile (exact-match keywords, 5+ skills, complete sections) alongside the posts.

---

*Compiled from 2026 sources including LinkedIn's March 2026 engineering blog (360Brew/GRMIS), AuthoredUp's 3M-post benchmark, Buffer (4.8M posts) and Sprout Social (~2B engagements) timing studies, MagicPost (2.6M posts), and multiple 2026 practitioner analyses. Single-vendor statistics are directional; re-verify quarterly as LinkedIn continues shipping algorithm changes.*
