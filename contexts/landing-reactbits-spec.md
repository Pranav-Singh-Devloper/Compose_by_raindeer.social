# Landing Page — React Bits Integration Spec
### Maps the animated mockup (`compose-landing-animated.html`) to real React Bits components for the Next.js build

**Read alongside:** `01-design-system.md` (§6 component map, §8 performance budget — both still authoritative), and the two mockup files (`compose-landing.html` static, `compose-landing-animated.html` animated) as the visual reference.

**Source:** React Bits — reactbits.dev / github.com/DavidHDev/react-bits. Install the **TS-Tailwind** variant of each component into `components/reactbits/` via `npx shadcn@latest add @react-bits/<Name>-TS-TW` (copy-paste ownership; self-hosted; satisfies CSP). Component names verified current as of this spec — if any was renamed/removed, pick the closest same-category equivalent and flag it.

---

## The dependency rule (this is the whole performance story)

React Bits splits cleanly, and this determines your bundle:
- **Text animations** (BlurText, SplitText, DecryptedText, CountUp, ScrollReveal, ShinyText) — CSS-driven, **zero or `motion`-only** deps. Cheap. Use freely.
- **Shader/particle backgrounds** (Particles, Aurora, Beams) — pull in **`ogl`** or **`three`**. Heavier. Use exactly ONE, lazy-loaded.

**Rules (from `01-design-system.md` §8, non-negotiable):**
1. **One WebGL/canvas background mounted at a time, ever.** The hero node-field is it. The exhibit's faint grid (in the mockup) must be **pure CSS** in production (a static SVG/CSS grid + one CSS-animated glow) — NOT a second canvas. Do not ship two live canvases.
2. Backgrounds **lazy-load** (`next/dynamic`, `ssr:false`), render a static CSS fallback first, and **pause offscreen + on tab-hidden** (IntersectionObserver + `visibilitychange`).
3. **Disable the heavy background** when: `prefers-reduced-motion`, `navigator.connection.saveData`, `deviceMemory < 4`, or touch devices below `md`. Fall back to the static CSS gradient/dot texture.
4. Approved animation deps: **`motion`** (text components) and **`ogl`** (the one shader background) — both already in §8's allowlist. Do **not** also add `framer-motion` (old name) or `gsap` unless a specific component hard-requires it, and flag it if so. **Never stack two animation runtimes.**
5. Self-host fonts via `next/font` (the mockup's Google Fonts CDN link must NOT ship — CSP blocks it). Fraunces, Inter, Spline Sans Mono.
6. Keep marketing first-load JS within the §8 budget (<300KB gz). The one shader background is the main cost — measure after integration.

---

## Section-by-section mapping

### Nav
No React Bits. Plain sticky header, blur backdrop, as in mockup.

### Hero background — the signature
**Mockup:** cursor-reactive node field (dots + connecting lines, blue glow near pointer — the deer "node" motif).
**React Bits:** **`Particles`** (Backgrounds) — the closest match, supports connect-lines + mouse interaction. Deps: `ogl`.
- Tune to the mockup's restraint: low particle count (~60–70 desktop), `particleColors={['#96938B','#5C93FF']}`, faint links, `moveParticlesOnHover`/mouse-repel enabled but subtle, slow drift. This is atmospheric, not loud (per your "subtle & on-brand" choice).
- Lazy-load, `ssr:false`. Static fallback: a CSS radial-dot texture at low opacity.
- Alternative if `Particles` feels too busy or heavy: **`DotGrid`** (Backgrounds) — simpler dot grid with pointer proximity glow, also on-brand. If bundle or motion feels off, prefer DotGrid.

### Hero hook — "Everyone can tell *it was AI.*"
**Mockup:** words blur-and-rise in on load; "was AI." scrambles then resolves.
**React Bits:**
- Wrap the headline in **`BlurText`** — `animateBy="words"`, `direction="top"`, `delay={140}` stagger. (CSS/motion, cheap.)
- The phrase **"was AI."** uses **`DecryptedText`** — `animateOn="view"` (fires once on load, NOT hover here), `speed={45}`, `revealDirection="start"`, `useOriginalCharsOnly={false}`, styled in the blue italic. Thematically perfect: the "AI" text *resolves into readability*, which is literally the product's job.
- Everything below (fold marker, expanded paragraph, buttons, fine print) → **`AnimatedContent`** or **`ScrollReveal`** wrappers with short staggered delays, OR simple CSS fade-up (mockup uses CSS — fine to keep, saves a dep). Once, on load.
- CTA button: optional **`ShinyText`**/shine sweep on the primary button (mockup has a CSS shine) — keep it subtle or drop it; do NOT also add `ClickSpark` (one effect per button max).

### Exhibit — the showstopper
**Mockup:** section + cards reveal on scroll; the red AI-tell underlines **draw in sequence**; cards hover-lift; faint grid behind.
**React Bits:**
- Section heading + caption → **`ScrollReveal`** (fires once in view).
- The two post cards → **`AnimatedContent`** wrappers (staggered reveal, `direction="up"`), plus a light hover-lift (CSS `transform` — don't need a component for hover).
- **The sequential red-underline draw is custom** (it's the signature moment of this section and no React Bits component does exactly "draw underlines on flagged spans in sequence"). Keep it as the mockup does: CSS `background-size` transition on `.flag` spans with staggered `transition-delay`, triggered when the section enters view. This is the one bespoke animation worth hand-writing — it *shows* the copyeditor marking the AI up, which is the whole argument.
- **Background:** pure CSS grid + one CSS-animated glow (NOT a canvas — rule #1). The mockup's second canvas is for preview only; production uses CSS here.
- `TiltedCard` is available but **do NOT use it** on these posts — a 3D tilt would trivialize the "read this real writing" moment. Restraint.

### Method steps
**Mockup:** each step reveals on scroll; "80%" counts up.
**React Bits:**
- Each `.step` → **`ScrollReveal`** or **`AnimatedContent`**, staggered.
- **"80%"** → **`CountUp`** — `to={80}`, `duration={1.2}`, `suffix="%"`, `startWhen` on view. (Cheap, motion-only.)

### Trust — schema assembly
**Mockup:** schema lines fade/slide in sequence to the `// there is no api_keys table` punchline.
**React Bits:**
- Copy side → **`ScrollReveal`** staggered.
- Schema block: **`AnimatedContent`** on the container, then the per-line stagger is a simple CSS/`motion` sequence (mockup does CSS `transition-delay` per `.ln`). Could also use **`TypewriterText`** to literally "type" the schema, but the line-by-line assemble reads cleaner and is less gimmicky — prefer the mockup's approach. The last line (blue) lands last: that timing is the punchline, keep it deliberate.

### Free + Footer
**React Bits:** `ScrollReveal` on the headline + body. Footer static. Nothing heavy.

---

## What NOT to do (guardrails)
- **No second live canvas.** Hero = the one shader background; everywhere else = CSS.
- **No effect stacking.** One animation per element. A button is ShinyText OR ClickSpark, never both. A card reveals OR tilts, never both.
- **No text animation on every headline.** BlurText/DecryptedText is the hero's moment; other section titles use the quieter ScrollReveal fade. Scrambling six headlines = the templated-AI look you're avoiding.
- **No `GradientText`, `GlitchText`, `FallingText`, `SplashCursor`, `BlobCursor`** — these read as generic "AI landing page" and fight the editorial/craft register. The brief is craft, not cyberpunk.
- Everything routes through the reduced-motion guard (mockup has it) and pauses offscreen.

## Definition of done for the rebuild
- [ ] Visual + motion parity with `compose-landing-animated.html` (hero node field, hook blur+decrypt, exhibit underline-draw, method count-up, schema assemble).
- [ ] Exactly ONE WebGL/canvas background in the DOM at any time; verify no second canvas ships.
- [ ] Lighthouse (throttled mobile) ≥90 with the background live; first-load JS within §8 budget — report the number.
- [ ] Reduced-motion: all animation stops, static layout intact, hero shows a still fallback.
- [ ] Background-tab CPU ≈ 0 (rAF loop pauses on `visibilitychange`); background pauses when scrolled past.
- [ ] Fonts self-hosted (no external font request); CSP unbroken; no third-party script on the page.
- [ ] No `framer-motion`+`motion` duplication and no `gsap` unless a component required it (flagged if so).
