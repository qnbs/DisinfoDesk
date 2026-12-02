# Creative Regression Audit — 2026-12-02

**Why:** the owner judged parts of the de-slopping programme (#302) an aesthetic and experiential regression. DisinfoDesk
became more generic, sterile and visually boring than intended. This audit inventories what the recent pull requests
removed or flattened, classifies each element, and plans its restoration. The principle (in `AGENTS.md`): de-slopping
removes deception, fabricated functionality, unsupported claims, defects and genuinely unnecessary complexity; it does
not remove creative identity, infotainment, atmosphere, humour or showcase value.

**State:** inventory and plan. Screenshots of the earlier, current and improved surfaces follow with the restoration
pull requests, taken in CI from the real renders (section 6).

## 1. Method and evidence

The merges since 2026-11-20 were compared file by file: lines removed and added in `apps/web/components`,
`apps/web/styles.css`, `apps/web/index.html`, `packages/ui` and the English locales, with the removed effect classes
(`animate-*`, gradients, shadows, blur, backdrop, glow, textures, console typography), icons, emojis and strings counted.
The earlier versions of the key components were read in full.

| Merge | UI lines removed | Effect classes removed | English strings removed | Main content |
| --- | --- | --- | --- | --- |
| #277 (`f1a7ce1`) | 885 | 34 | 49 | invented live metrics, scores about real people, the AI loading HUD |
| #319 (`3ddd86b`) | 1,089 | 38 | 105 | the boot console of the onboarding, settings without effect |
| #331 (`4c4b5e1`) | 2,660 | 71 | 221 | navigation and layout, the skull, the header visualizer, the danger page |
| #281, #297, #300, #313 | 99–205 each | ≤ 2 each | 5–24 each | templated facts, untrue values, the on-device AI |

## 2. Classification

The categories of the owner's direction: **D** genuine functional defect · **M** misleading or fabricated functionality ·
**U** unsupported scientific claim · **C** legitimate creative expression · **I** valuable infotainment · **S** valuable
showcase · **V** distinctive visual identity · **R** mixed element, redesign · **O** obsolete or unnecessary.

| # | Element (removed by) | Before | Now | Class | Proposal |
| --- | --- | --- | --- | --- | --- |
| 1 | Skull of the Generator in the navigation (#331) | `Skull` icon on the satire generator | a generic icon | V, C | Restore the skull, with a playful hover; keep it on every surface that names the generator. |
| 2 | Welcome Agent Intro Console (#319) | "DisinfoDesk OS // Boot": typed boot lines, cyber grid, noise, radial glow, scanlines, blinking cursor, glass card, "Briefing n/7", INITIALIZE, "Welcome, Agent." | a plain three-step dialog | S, V, R | Restore and advance (section 4.2). The fictional system claims ("Mem: 64TB OK", "Connecting to Gemini 2.5 node…", "Identity confirmed") become checks of the real state. |
| 3 | Onboarding emojis and briefing tone (#319) | ✦ 🔒 ✓ ⚠, "TARGET_LOCK", "AI UPLINK — Dr. Veritas is ready" | neutral text | C | Restore the iconography and the voice; "AI uplink" names the real provider state. |
| 4 | Console typography (#277, #319, #331) | mono, upper case, wide tracking for labels across pages | mostly removed | V | One token for console labels in the design system; used consistently, readable at AA contrast. |
| 5 | Ambient layout effects (#331) | 12 animations, 9 shadows, 7 backdrop blurs, glows in `Layout.tsx` | flat surfaces | V | Restore as tokens: glass surfaces, glow accents, ambient background; reduced motion turns movement off. |
| 6 | Header visualizer (#331, file deleted) | canvas animation driven by the real app state (idle, busy, alert, listening) | gone | V, S | Restore: decorative (`aria-hidden`), paused when hidden or with reduced motion, driven by real state only. |
| 7 | Dashboard intelligence console (#277) | "UPLINK: STABLE", "NODE: GEMINI-PRO", latency, "DEFCON 4", system load, "LIVE FEED" ticker | removed with the console layout | M → R | The values were invented and stay gone. The console comes back with real data: catalog counts, recent own analyses, online state, vault state, configured provider; the ticker scrolls real catalog entries. |
| 8 | AI loading HUD (`GenerationHUD`, #277) | breathing animation, overlay, `SYS_LOG` panel, invented tokens per second, latency and percent | simplified | M → R | Restore the HUD and its log; show only measured values: elapsed time, characters received, provider and model. |
| 9 | Danger page framing (#331) | "PROTOCOL OMEGA", "CRITICAL ALERT", DEFCON readiness | plain list | V, I; M for DEFCON | Restore the title and the dramatic framing as recognizable staging; no alert level, because none is measured. |
| 10 | Threat radar and severity scatter (#331, files deleted) | charts of danger, impact and virality scores | gone | U | Stay removed while the scores have no documented method (#145, #146). A chart of real catalog data (categories, origin years) can take the place. |
| 11 | Author psych profile and influence radar (#277) | "Neural profiling", rhetoric and manipulation scores of real people | gone | M, U | Stays removed: invented analyses of real people. |
| 12 | Help and settings telemetry charts (#277) | random telemetry | gone | M | Stays removed. The console styling of Help and Settings returns with real facts: version, storage used, provider configured. |
| 13 | Chat footer "Encryption / Latency" (#277) | constant or random values | gone | M → R | Show the measured duration of the last answer and the real protection state of the keys. |
| 14 | Settings sections Advanced tools, Backup manager, Performance controls (#319) | controls without effect | gone | M, O | Stay removed; the console styling of the settings primitives (glow, tracking) returns. |
| 15 | Settings primitives styling (#319) | upper-case labels, tracking, glow on active controls | plain | V | Restore through the tokens of item 4 and 5. |
| 16 | Theory detail hero (#331) | cinematic header, drop shadows, console labels | flatter | V | Restore the cinematic hero; the AI disclaimer and honest sources stay. |
| 17 | Remote textures (earlier) | carbon-fibre texture from a third-party host | local `texture-weave` | O (privacy) | Keep local textures; extend the set in the design system. |
| 18 | On-device AI (#313) | Transformers.js fallback | gone | D (blocked by the CSP, 10 of 13 vulnerabilities) | Stays removed (decision D-2). |

## 3. What stays removed, and why

Items 10, 11, 12, 14 and 18, and the invented values inside items 2, 7, 8, 9 and 13: they told users something false
about real people, about measurements or about what the app does. The direction is explicit that fabricated evidence,
invented live metrics, fictional security operations, nonfunctional settings and automatic billable AI requests do not
return.

## 4. Restoration and advancement

### 4.1 Design language first

One coherent language instead of scattered effects, in `packages/ui` and `apps/web/styles.css`:

- tokens for console labels, glass surfaces, glow accents, ambient backgrounds (grid, noise, radial light) and motion;
- one reduced-motion switch that stops every animation, and contrast at WCAG 2.2 AA on every surface;
- no new heavy dependency; effects in CSS and small canvas code, within the bundle budget.

### 4.2 Welcome Agent Intro Console

The boot sequence returns as a skippable cinematic first start:

- typed lines that report the real state: secure context, local vault available, encryption available, language,
  catalog loaded (with its real count), AI provider configured or not; a failed check is shown as such;
- "Welcome, Agent." and the briefing voice stay, clearly as staging;
- skip at any time (button and Escape), the age and privacy consent unchanged and never bypassed, focus managed,
  reduced motion shows the final state at once; DE and EN.

### 4.3 Order of the pull requests

1. Design tokens and ambient layout (items 4, 5, 15).
2. Navigation: the skull and playful sub-labels (items 1, 3).
3. Welcome Agent Intro Console (item 2).
4. Header visualizer and the AI loading HUD with measured values (items 6, 8).
5. Dashboard intelligence console with real data (item 7), chat footer (item 13).
6. Danger page framing and a chart of real catalog data (items 9, 10).
7. Theory detail hero, Help and Settings console styling (items 12, 16).

Each pull request is focused and independently reviewable, keeps every honesty, privacy, consent and accessibility fix,
and stays within the bundle and performance budgets.

## 5. Acceptance

A restoration is accepted when it is more distinctive than before, deceives no one, and passes: unit and E2E tests,
axe accessibility checks, keyboard use, reduced motion, light and dark themes, DE and EN, mobile and desktop widths,
the bundle and Lighthouse budgets, and the desktop rehearsal on Windows, macOS and Linux.

## 6. Screenshots

Each restoration pull request attaches screenshots of the surface as it was before #277/#319/#331 (from `12830dd`, the
last state before #277), as it is on `main`, and as the pull request renders it, taken by Playwright in CI at
mobile and desktop widths and in both languages.
