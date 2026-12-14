---
name: disinfodesk-creative-remaster
description: Preserve and elevate DisinfoDesk's cyber-intelligence visual identity, dual Dark/Light theme parity, decorative motion with calm reduced-motion alternatives, and functional honesty during UI/UX or route remasters. Use when designing, styling, or refactoring React components, layouts, or CSS in DisinfoDesk. Do not use for backend/CI-only tasks or non-UI refactors.
---

# DisinfoDesk Creative Direction & Dual-Theme UI Engineering

Use this skill when modifying or remastering any DisinfoDesk view, shell component, modal, or styling token. Authoritative creative direction lives in `AGENTS.md` (*Creative identity*) and `docs/CREATIVE_AUDIT_2026-12-02.md`.

## 1. Creative Identity North Star

- **De-slopping is never creative destruction.** Remove deception, broken controls, unsupported claims, and genuine complexity — never flatten atmosphere, deliberate infotainment, humor, or visual craft into generic minimalism.
- **Preserve established feature names and iconography** (`apps/web/components/layout/navigation.ts`):
  - The Archive (`Scroll`), Author Library (`Feather`), Virality Simulator (`Activity`), Generator / Fabricator (`💀` / `Skull`), The Vault (`Database`), Threat Matrix (`ShieldAlert`), Media Library (`Film`).
  - Treat the approved Earth Globe, boot console, oscilloscope `PageHeader`, Printer Bay, entropy field, and Reality Distortion controls as the minimum baseline — not the ceiling — preserving their recognizable identity when refining or advancing them.
- **Evolving dual-reference craft (`#381`, `#383`, `#220`, `#221`):** Earth Globe (atmospheric depth, luminous detail, deliberate motion, console bridge) and The Vault (functional workbench clarity, toolbar/list/inspector ergonomics) are *evolving exemplars*, not frozen templates. Follow `inspect -> diagnose -> refine exemplar -> promote proven shared primitives via #221 (e.g. SectionPanel, SECTION_HAIRLINE_CLASSES) -> propagate` while keeping distinct route layouts and preserving layout contracts (such as docked desktop `vault-inspector` remaining `position: static`).
- **No generic SaaS restyle:** favor restrained luminous cyan/purple console accents, glass/layered hierarchy, monospaced metadata labels, and high-craft typography over flat grey cards.

## 2. Functional Honesty Boundary

Decorative, fictional, simulated, or illustrative elements are welcome when clearly framed as such, but **never**:

- restore fabricated live telemetry, invented security operations, fake version strings, or synthetic scores about real people;
- add nonfunctional settings or dead controls;
- trigger automatic billable AI requests without explicit user intent;
- bypass age/privacy consent (`ConsentGuard`) or KeyVault/BYOK boundaries.

## 3. Dual-Theme Dark & Light Parity

Both Dark (`:root[data-appearance='dark']`) and Light (`:root[data-appearance='light']`) themes are first-class citizens (`apps/web/utils/appearance.ts` and `packages/ui` / `apps/web/styles.css`):

- Verify every changed surface in **both** Dark and Light appearances (and System preference).
- Respect `apps/web/__tests__/components/contrast.test.ts` and verify beyond its static scope:
  - Its static regex checks standard `text-<color>-<shade>` tokens in `apps/web/components/` and `apps/web/contexts/` against `slate-900` plus explicit light-theme contracts, but it does **not** measure `text-black`, arbitrary/CSS-variable colours, or very dark shades like `text-slate-950` on dark surfaces.
  - Always verify real rendered contrast in both Dark and Light appearances with browser `axe-core` checks (`a11y.spec.ts` or targeted Playwright axe scans) rather than relying solely on the static regex test.
  - Use explicit paper-ink or dark-island styling (`appearance-dark-island` when intentionally dark inside Light mode) rather than faint mid-slates (`text-slate-700`, `text-slate-500`), and never apply blanket grey overrides that erase deliberate accent readability.

## 4. Motion, Accessibility & Responsive Verification

- **Motion as a product quality:** preserve purposeful animations (`animate-scan`, `animate-trace`, `nav-rattle`, reveal effects) and provide a calm `prefers-reduced-motion` / `motion-reduce:` alternative instead of deleting motion globally.
- **WAI-ARIA & keyboard discipline:** follow WAI-ARIA APG patterns for dialogs, comboboxes, tabs, and disclosures; guard IME composition (`event.isComposing`), manage focus cleanly on open/dismiss, and enforce `>= 44px` touch targets on interactive mobile controls.
- **Single Command Palette entry & app-wide intentional text-entry focus (`#474`, `#224`, `#222`):**
  - Keep a single visible global Command Palette trigger (`Terminal` icon, `data-command-palette-trigger="true"`, `>= 44×44px`) in the top-right app shell (`ShellHeader` in `MobileBars.tsx`) plus `Ctrl/Cmd+K`; never reintroduce duplicate global palette launchers in `PageHeader`, `Sidebar`, or `MobileNavSheet`.
  - Never auto-focus `<input>`, `<textarea>`, or `contenteditable` elements on route mount, wizard step entry, dialog/inspector open, or passive coarse-pointer focus restoration (no `autoFocus`, no mount `inputRef.current?.focus()`, no global blur/`readonly` hacks). Use meaningful non-editable initial focus targets (dialog container, close button, or heading) so mobile virtual keyboards appear only after deliberate user interaction or physical-keyboard typing. Always distinguish DOM focus / emulated mobile Chromium tests from physical Android/iOS native virtual-keyboard verification.
- **English-primary canonical localization (`#225`, `#220`, `#202`):**
  - English (`en`) is the canonical primary, default, and fallback language. Every single-language surface (`index.html`, SEO/OG/Twitter, `<noscript>`, `config/pwa.ts` manifest/shortcuts keeping `id: 'disinfodesk-v3'`, `metadata.json`, `src-tauri/tauri.conf.json`, technical docs) MUST use English (`DisinfoDesk: The Encyclopedia` / `An interactive compendium of modern myths and conspiracy theories`).
  - Maintain full, equally qualified DE and EN runtime parity (`apps/web/locales/{en,de}/`) with resolution precedence `explicit user preference -> supported browser/system locale -> en`, pre-mount `theme-bootstrap.js` + runtime `LanguageContext` synchronization of `document.documentElement.lang` and `document.title`, and explicit documentation of static OS/PWA shortcut localization limits.
- **Visual proof:** capture real browser screenshots in Playwright against the built preview across Desktop (e.g. `1440×900`) and Mobile (`320px` / `390px`), Dark and Light, and DE and EN locales (German strings are frequently longer — check for label clipping and border crowding). Run `a11y.spec.ts` for changed routes.
