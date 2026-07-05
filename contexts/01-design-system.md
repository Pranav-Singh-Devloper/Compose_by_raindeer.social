# 01 — Design System & Frontend Spec
### Compose — by raindeer.social · read alongside `00-project-context.md` for ANY task that touches UI

**Design brief in one line:** a dark, precise, blue-lit workspace that feels engineered rather than decorated — motion is evidence of quality, never noise. Trust is the aesthetic.

---

## 1. Brand & naming

- Product name: **Compose**. Full lockup: **Compose — by raindeer.social** (navbar: deer mark + "Compose" wordmark + small muted "by raindeer.social"). Favicon/app icon: deer mark only.
- The logo's DNA — **nodes connected by lines** (circuit-antler) — is the visual motif of the whole product. It reappears in the hero background, the Stepper connectors, and the signature animation. Never use literal deer/antler illustration elsewhere; the *node-and-line* abstraction is the brand, not the animal.
- Company spelling is `raindeer.social`, lowercase, never "reindeer".

## 2. Color tokens (dark theme — CSS variables in `app/globals.css`)

Derived from the logo's royal→azure gradient. Backgrounds are blue-tinted near-blacks, not pure black (pure #000 reads harsh; tinted dark reads engineered).

```css
--bg:          #070B14;   /* page base */
--surface:     #0D1524;   /* cards, panels */
--surface-2:   #131D31;   /* raised: modals, popovers, inputs */
--border:      rgba(148,171,255,0.10);
--border-hi:   rgba(148,171,255,0.22);      /* focus/hover borders */

--antler-800:  #1E3A8A;   /* gradient start (logo deep royal) */
--antler-600:  #2563EB;   /* primary actions */
--antler-400:  #4D8DFF;   /* hover, links, glow accents */
--grad-brand:  linear-gradient(135deg,#1E40AF 0%,#3B82F6 100%);

--text:        #E8EDF7;   /* primary */
--text-2:      #93A5C4;   /* secondary/muted */
--success:     #34D399;   /* published */
--warning:     #FBBF24;   /* token expiring, accessibility meter */
--danger:      #F87171;   /* failed */
```

Rules: gradient (`--grad-brand`) is reserved for primary CTAs, the wordmark moment, and active states — never body text, never backgrounds of large areas. One accent family (blue); semantic colors only for status. All text/background pairs must pass WCAG AA 4.5:1 (the tokens above do — verify if you adjust).

## 3. Typography

| Role | Face | Usage |
|---|---|---|
| Display | **Space Grotesk** (variable, wght 300–700) | Headlines, hero, section titles. Geometric + technical = matches the wordmark. Also the variable font powering Variable Proximity |
| Body/UI | **Inter** | Everything interactive and dense: editor chrome, settings, cards |
| Utility/mono | **JetBrains Mono** | API keys, masked keys, URNs, timestamps, code-ish trust content — a BYOK product *should* render keys in mono |

Self-host all three via `next/font` (satisfies CSP `'self'`; zero external font requests). Subset Space Grotesk variable and load it **only** on routes using Variable Proximity. Scale: display clamp(2.25rem→4rem), h2 1.75rem, body 0.9375rem/1.6, caption 0.8125rem. Sentence case everywhere; no all-caps except tiny eyebrow labels (tracking 0.08em, `--text-2`).

## 4. Motion principles

1. **Trustworthy = restrained.** UI transitions 150–250ms; marketing reveals 400–700ms; ease `cubic-bezier(0.22,1,0.36,1)`. Nothing bounces in the app.
2. **Play once.** Every scroll/mount text animation fires once (`once: true`); no looping decoration except the two tickers (§6).
3. **Transform/opacity/filter only.** Never animate layout properties (width/height/top/margin). `will-change` only while animating.
4. **Reduced motion is a hard floor.** Global `<MotionSafe>` wrapper: honors `prefers-reduced-motion` AND an in-app "Reduce motion" toggle (client-persisted). When on: text appears instantly, backgrounds render as their static CSS-gradient fallback, tickers stop, signature animation shows final frame. Every animated component in this doc must route through it — no exceptions.
5. **The editor is sacred.** Nothing animates while the user types. Keypress→paint must stay under one frame; all app-route animation is entrance/exit micro-motion that has finished before interaction begins.

## 5. Signature element (spend the boldness here, nowhere else)

**The mark draws itself.** On marketing first load, the deer logo renders as an SVG line-drawing animation — strokes tracing node-to-node like a circuit powering on (`stroke-dashoffset`, ~1.2s total, staggered per path, once per session, reduced-motion → instant final frame). Small version in the navbar; large watermark version behind/beside the hero copy. This is custom SVG + CSS (cheap: compositor-only), not React Bits. Ask the owner for the SVG source of the logo; if unavailable, trace a simplified 20–30 node version faithful to the attached mark.

The same node motif continues: hero background is a **Dot Grid** field (§6) whose dots glow `--antler-400` near the pointer — the constellation the antlers came from.

## 6. React Bits usage map

Source: **reactbits.dev (DavidHDev/react-bits)** — install the **TS-Tailwind** variant of each component via the shadcn/jsrepo CLI into `components/reactbits/` (copy-paste ownership: self-hosted code, satisfies CSP `'self'`, tweak props/source freely). If a named component has been renamed/removed, pick the closest same-category equivalent and flag it in your summary.

### Marketing routes `/(marketing)` — where the show lives

| Placement | Component | Config & perf notes |
|---|---|---|
| Hero background | **Dot Grid** (preferred: canvas, cheap, on-brand nodes) — alt: **Aurora**/**Beams** ONLY if Dot Grid disappoints | ONE background per page, hero only. Colors from tokens. Pause via IntersectionObserver offscreen + `visibilitychange`. DPR cap 1.5. Static `--grad-brand`-tinted fallback renders first; canvas lazy-mounts (`next/dynamic`, `ssr:false`). Disabled when: reduced motion, `saveData`, `deviceMemory < 4`, or touch devices below md breakpoint |
| Hero H1 | **Split Text** | Once, on load, 40–60ms stagger, y+opacity only |
| Hero subline | **Blur Text** | Once, 150ms after H1 |
| Brand moment ("Compose") | **Variable Proximity** | Exactly ONE headline, ≤3 words, Space Grotesk variable wght axis, pointer devices only (static on touch), radius tuned small |
| Platform strip | **Scroll Velocity** | "LinkedIn ● X — soon ● Instagram — soon ● YouTube — soon" ticker; transform-only, pausable, slow (trust ≠ frantic) |
| Feature cards | **Spotlight Card** or **Magic Bento** | Pick ONE style for all cards. Hover-only cost |
| Security section stat/keys line | **Decrypted Text** (one line, once — thematic nod to encryption) + **Count Up** for the $0/mo cost math | Keep Decrypted Text OFF headings elsewhere — glitch aesthetics read untrustworthy at scale |
| How it works (Connect → Bring key → Compose) | **Stepper** | Connector lines styled as node-and-line motif |
| CTA button | **Star Border** (subtle, brand blues) or plain gradient + **Click Spark** on click | One effect, not both stacked |
| Logo/tool strip (Groq, Tavily, LinkedIn) | **Logo Loop** | Grayscale logos, `--text-2` tint |

### App routes `/(product)/app` — where the work lives

**No WebGL, no canvas backgrounds, no cursor effects, no GSAP — ever.** Allowed, all through `<MotionSafe>`: **Animated List** (posts list entrance, once), **Fade Content / Animated Content** (panel/route transitions ≤200ms), **Count Up** (character counter settle, generation-complete stat), plain CSS micro-interactions (button press scale 0.98, focus rings). Skeletons > spinners. The preview updating live *is* the delight; don't decorate around it.

## 7. Post preview — dual theme (independent of site theme)

The preview component gets its own Light/Dark toggle (LinkedIn's two modes), defaulting to Light, remembering the user's last choice client-side. Tokens live beside the clamp constants in `lib/preview/constants.ts`, all marked `// CALIBRATE against real LinkedIn`:

```ts
light: { canvas:'#F4F2EE', card:'#FFFFFF', text:'rgba(0,0,0,0.9)',
         text2:'rgba(0,0,0,0.6)', divider:'#E8E8E8', link:'#0A66C2' }
dark:  { canvas:'#000000',  card:'#1B1F23', text:'rgba(255,255,255,0.9)',
         text2:'rgba(255,255,255,0.6)', divider:'#38434F', link:'#71B7FB' }
```

Truncation fold behavior must be verified in BOTH themes (fonts render slightly differently on dark). The phase-4 drift test runs both.

## 8. Performance budget (hard numbers — treat as acceptance criteria)

- Marketing: LCP < 2.5s, CLS < 0.1, INP < 200ms, Lighthouse Perf ≥ 90 (mid-tier mobile throttling). First-load JS < 300KB gz; every canvas/GSAP chunk lazy-loaded below the fold.
- App: keypress→paint < 16ms in the editor with preview live; route transitions < 200ms; zero animation work in the typing path (verify with a Performance trace while typing 200 chars).
- Max ONE animated background mounted at any time, anywhere. All rAF/canvas loops stop when offscreen or tab hidden (test: background tab CPU ≈ 0%).
- Approved animation deps (pre-cleared re: context invariant 10): `gsap`, `motion`, `ogl` — and `ogl` only if a WebGL background is actually chosen. Nothing else without flagging.

## 9. Voice & microcopy

Plain verbs, sentence case, specific over clever. Actions keep their name through the flow: **Publish** → "Published". Errors state what happened and the next step, never apologize vaguely ("LinkedIn rejected the post (429 — daily limit). Try again after midnight PT."). Trust copy states checkable facts, not adjectives: "Your key stays in this browser — verify in the source" beats "bank-grade security". Empty states invite the next action ("No posts yet. Write your first — takes 2 minutes.").

## 10. Multi-platform posture (design only — no code stubs)

Everywhere a post meets a platform (post cards, preview header, publish dialog), render a generic **platform chip** (icon + name) rather than hardcoded LinkedIn styling, so X/Instagram/YouTube become new chips, not redesigns. Marketing may say "More platforms coming"; the app never shows disabled fake options.

## 11. Where this lands per phase

- **Phase 0:** tokens + fonts + `<MotionSafe>` + editor micro-interactions + dual-theme preview (§7).
- **Phase 1:** vault/settings screens (mono for keys, §9 copy), generation streaming UI (no decoration while streaming).
- **Phase 4:** the full marketing mapping (§6), signature animation (§5), budget verification (§8) added to its Definition of Done.
