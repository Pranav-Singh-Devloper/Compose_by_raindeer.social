# Phase 6 — Blog & Research Hub
**Objective:** a public `/blog` (SEO + credibility for prospects) that also surfaces contextually in-app (help existing users write better), hosting polished articles rewritten from the research.

**Prerequisites:** Phases 0–4 complete. Read `00-project-context.md` and `01-design-system.md`. This is small and independent — can be built before, after, or alongside Phase 5.

---

## Why this matters (from the research itself)
The company-page research §3.3/§10.4 makes the case directly: LinkedIn *articles and blogs are indexed by Google and increasingly cited by AI search engines* (feed posts are not). A blog of genuinely useful, specific, well-structured content is one of the few durable, compounding discovery surfaces — and for a product whose whole pitch is "we understand how LinkedIn actually works," publishing that understanding *is* the marketing. The blog is proof of expertise, not decoration.

---

## Tasks

### T1 — Content model (MDX or headless, file-based first)
Keep it simple and fast: **file-based MDX** in `content/blog/*.mdx` (no CMS needed at this stage). Each article has frontmatter: `title`, `description`, `category`, `readingTime`, `publishedAt`, `updatedAt`, `author`, `tags`, `coverImage?`. A typed loader (`lib/blog/index.ts`) reads and validates frontmatter with Zod, sorts by date, and supports filtering by tag/category. The first article (`how-linkedin-works-2026.md`, already written) ships as the launch post; the company-page research becomes the second article (rewrite it to the same polished, honest standard — do NOT paste the raw research doc).

### T2 — Public blog routes `/(marketing)/blog`
- `/blog` — index: article cards (cover, title, description, category, reading time, date), filterable by category/tag. Design per `01-design-system.md` — same engineered-blue system, `Spotlight Card` or the marketing card style already chosen, Split Text on the page title only. No heavy animation; blog is a reading surface, keep it calm and fast.
- `/blog/[slug]` — article: clean long-form reading layout (generous line-height, ~68ch measure, Space Grotesk headings / Inter body / JetBrains Mono for any code or metrics callouts). Reading-progress indicator is fine (cheap, compositor-only). A subtle, honest inline CTA to Compose partway down and at the end — framed as the blog's own "engineered odds" voice, never "our AI makes you go viral."
- **SEO is the point:** per-article `<title>`, meta description, Open Graph + Twitter card tags, canonical URL, JSON-LD `Article` structured data (this is what makes Google/AI-search pick it up — the research §10.4 rationale). Generate an RSS feed and include blog URLs in the sitemap. This is the one place third-party-script-free static rendering directly pays off in load speed, which is itself a ranking factor.

### T3 — Honest-content guardrail (applies to every article)
Same framing invariant as Phase 5: articles present **engineered odds, not guarantees**; cite the research honestly (single-vendor stats are directional; re-verify quarterly); keep the "last reviewed" date current. The voice is the trustworthy-expert voice that is the brand's whole wedge — useful, specific, and candid about limits. Commit the two source research docs to `docs/research/` as the citable basis.

### T4 — In-app contextual surfacing
The "both" requirement: surface relevant blog content inside the product where it helps in the moment, WITHOUT nagging.
- A quiet "Learn" / resources entry in the app nav linking to the blog.
- **Contextual tips:** when the editor's accessibility meter fires (Phase 4), or when a user picks an architecture/hook, offer a small, dismissible "Why this works →" link to the relevant article section. These must respect the design system's restraint (nothing animated in the editor, dismissible, never modal-blocking). Reuse the accessibility-meter dismiss pattern.
- Do NOT pull the blog into the app behind auth or duplicate content — link out to the same public articles (one source of truth, good for SEO).

### T5 — Analytics (marketing-only, consistent with the trust posture)
Blog pages may use the single approved marketing analytics origin (Plausible/Umami) already allowed by the marketing CSP — never a third-party script on app routes. Track article views to learn which topics land; no per-reader tracking, no session replay.

## Guardrails
- No CMS, no database for content in this phase — file-based MDX keeps it fast and versionable. Revisit only if non-technical authors need to publish.
- Blog stays on the marketing CSP (one analytics origin max); the app-route zero-third-party-script rule is untouched.
- Never republish the raw research docs as articles — they're the *source*; articles are the polished, readable rewrite (the flagship article shows the standard).

## Definition of Done
- [ ] `/blog` and `/blog/[slug]` render the flagship article correctly, fast, with full SEO tags + JSON-LD `Article` structured data (validate with a structured-data testing tool).
- [ ] Second article (company-page research, polished rewrite) published to the same standard.
- [ ] Lighthouse SEO + Performance ≥95 on an article page (it's static — this should be easy, and it's the whole point).
- [ ] In-app "Learn" link + at least one contextual "Why this works" tip wired to the accessibility meter, dismissible, non-blocking.
- [ ] RSS + sitemap include blog URLs; OG/Twitter cards render correctly in a link preview.
