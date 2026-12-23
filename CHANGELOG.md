# Changelog

All notable changes to DisinfoDesk are recorded here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), versions follow
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

A version gets its section in the commit that is tagged, because the release workflow takes its notes from there.
The date is the date of the tag. "Prepared" means that the
version number is in the repository, "released" that a GitHub release was published, "verified" that the published
packages were checked. Entries describe what a change does for users; purely internal work is marked *Internal*.

## [Unreleased]

### Added
- Added a qualitative **Evidence & Uncertainty Rubric** (`EvidenceRubricPanel` + `evidenceRubric.ts`) and collapsible **Pluralistic Research Landscape** discovery drawer (`ResearchLandscapePanel` + `researchLandscape.ts`, 33 unqualified portals across 6 categories with symmetrical claim-level caution notes and zero automatic requests) to **Archive / Theory Detail** (`/archive/:theoryId`), backed by a live-verified bilingual bibliography batch (`t2` Chemtrails, `t11` Younger Dryas competing scholarship, `t16` JFK competing Warren Commission / HSCA primary reports) with claim-relative roles and explicit source limitations, plus a shared Vault/Globe-informed `SectionPanel` primitive (`#221`) reused across Archive and Generator (#375, #400, #401, #144, #145, #153, #368, #221).
- Expanded **Generator** (`/satire`) with an 8-specimen bilingual offline **Curated Specimen Gallery** covering all eight narrative archetypes and all four output formats, archetype-aware offline specimen loading, an inline paginated **Saved in Vault** shelf to reopen saved and legacy satire artifacts directly into the studio and rhetorical debrief, 44px domain filter touch targets, and reduced-motion animation guards (#371, #372, #176, #507).
- Extended continuous collection browsing (#472) to **The Vault** (`/database`): large local IndexedDB banks now render incrementally in batches of 12 via `CollectionFooter` (observing the inner Vault scroll pane at desktop split widths and falling back to the route scroll container on mobile/auto-height layouts, with an accessible Load More fallback, rendered/total index readout, 44px clear-search control, and reduced-motion Back to top) (#506).
- Extended bounded session state restoration (#471) and continuous collection browsing (#472) to **Saved Analyses** (`/analyses`): opening a saved theory or media analysis now updates the detail Back button and contextual command palette entry to return directly to Saved Analyses while restoring search query, type filter, sort order, loaded range, scroll anchor, and keyboard focus; long lists batch incrementally via `CollectionFooter` with accessible Load More fallback and 44px touch targets (#505).
- Without an API key, the fact check and the analysis of an entry no longer end in an error. They say so before anything is sent and offer two ways: continue without AI, for this request only, or set up a key, which opens the right field. (#539)
- The chat, the generator, the Theory Lab and the illustration of an entry also say that a key is missing before anything is sent. The chat can answer one question by fixed rules, the generator loads an example, and the unsent question is kept. (#541)
- The model settings load the current models of Gemini, xAI and Anthropic from the provider when a key is stored, with their names. The built-in list remains for defaults and prices. (#538)
- The model list is up to date: Claude Sonnet 5.6 (new default for Anthropic) and Opus 5.6, Gemini Helium, Gemini 4 Neon and Gemini 4 Carbon. A stored choice is kept. Image generation uses Gemini Nano Banana 3 and the voice mode Gemini Live 1. (#537)
- A persistent Dark, Light, and System appearance preference in Settings, with legacy installs retaining the established dark appearance (#469).
- Back navigation from Archive, Authors, and Media Culture details restores the originating list context—filters, search, view mode, loaded range, scroll position, and focus—from a bounded in-memory snapshot for the current page session (#483, #487, #471). Snapshots clear on data reset or reload. Restoration aligns to the matching item and relative offset (with saved pixel fallback) and stabilizes the anchor across async post-mount layout reflows for a bounded 1.2s settling window that cancels immediately on the first user scroll or navigation input. Broader browser, tab-switch, and Tauri/PWA restoration remain tracked in #471.
- Continuous collection browsing in The Archive, Author Library, and Media & Culture now automatically appends the next local catalog batch on user scroll intent (wheel, touch, scrollbar drag, or scroll keys) while keeping an accessible manual Load More fallback, progress counter, calm end-of-catalog status, and reduced-motion-aware Back to top button (#472).
- Command Palette now surfaces route-scoped contextual actions (`THIS VIEW` / `AKTUELLE ANSICHT`) across The Archive, Theory Detail, Author Library, Media & Culture, Media Detail, Generator (offline specimen & safe output actions, never automatic paid AI calls), The Vault (bank switching and refresh), and Settings (section switching) with automatic unmount cleanup and live execution-time checks, adds bounded 1-edit typo tolerance in local ranking, highlights matched title substrings safely without HTML injection, documents the shortcuts in Help, and focuses the dialog container instead of the text input on open so touch/mobile virtual keyboards do not pop up automatically (#474).

### Security
- Updated `fflate` to 0.8.4, which the PDF export uses and for which Snyk reports a high-severity issue in 0.8.3. *Internal:* a weekly Snyk scan covers the npm packages. (#535)
- Vault exports now also redact provider keys that were pasted into chats, analyses or satires. (#535)
- Hardened deterministic AI prompt-boundary hygiene (`PROMPT_VERSION` bumped to `3`) by wrapping `mediaPrompt` (`title`, `type`) and `satirePrompt` (`archetype`) inputs in `wrapUserContent`, clamping/sanitizing numeric `year` and `paranoiaLevel` prompt parameters, stripping soft-hyphen and Unicode bidirectional override/isolate characters (`\u00AD`, `\u202A`–`\u202E`, `\u2066`–`\u2069`) before marker neutralization, and removing dead untranslated legacy fallback strings from `services.json` (deterministic boundary regression coverage, not a guarantee of model-level semantic instruction isolation; #148, #149, #302).

### Fixed
- Results of the fixed rules are no longer described as the assessment of an AI model, on screen and in exports. The rules list sources by the classification of the archive, so a source that refutes a claim no longer counts in its favour; without a source the result is "not sufficiently supported". (#539)
- An analysis by the fixed rules no longer replaces a stored analysis by an AI model. (#539)
- Answers by the fixed rules and messages of the app no longer look like answers of an AI in the chat. Messages of the app are neither saved nor exported nor sent to a provider. Questions show their time, and bold text no longer shows asterisks. (#541)
- On phones, the bottom navigation no longer covers the input of the chat. (#541)
- New Gemini API keys are accepted (#534). Google AI Studio now creates keys that start with `AQ.`, which the app refused to save; the connection test now decides instead of the prefix.
- A key that could not be tested because Google was unreachable is no longer reported as validated (#534).
- Logs and vault exports no longer contain provider keys (#534).
- The API key guides no longer promise fixed free quotas or credits that the providers do not confirm; they link to the current price pages instead. (#537)
- The chat button for the voice mode says what it does; it was labelled as voice output. *Internal:* a browser test covers the way from a new Gemini key to analysis, chat and voice. (#538)
- After an upgrade, release notes wait until you accept the current privacy notice (#528).
- Hardened PWA Service Worker update and persistent-profile recovery (#210, #518): gave unhashed `assets/theme-bootstrap.js` an explicit Workbox MD5 revision (`dontCacheBustURLsMatching`), migrated to a clean DisinfoDesk-scoped precache prefix (`disinfodesk-v2`) with strict HTTP 200 non-empty / non-HTML payload sanity checks during SW installation (not cryptographic SRI), serialized Workbox installation between read-only precache corruption detection and post-install qualification with conditional `skipWaiting` activation exclusively when an existing DisinfoDesk precache is proven corrupted (never deleting caches during `install`, preserving `<UpdateNotice />` user consent on healthy parallel tabs, and letting the next reload/navigation boot cleanly from the repaired precache), wired boot-recovery Reload to arm a single-shot deadline and activate waiting/discovered DisinfoDesk workers, and added bounded 15-minute visibility and `online` update checks.
- Added a CSP-safe bilingual boot-failure recovery guard in `theme-bootstrap.js` and fail-closed post-deploy live Pages asset integrity verification (`scripts/ci/verify-pages-deploy.mjs`) in `ci-cd.yml` so a 0-byte CDN/Pages startup chunk never leaves users stuck on a silent blank reload screen while preserving all local Vault and IndexedDB data (#516, #517).

### Changed
- The app starts with about 63 KB less script: the texts of the satire studio, the help and the release notes now load with those pages. (#536)

- Established English (`en`) as the canonical primary, default, and fallback language across all single-language surfaces (`apps/web/index.html`, SEO/Open Graph/Twitter tags, `<noscript>`, PWA manifest/shortcuts in `apps/web/config/pwa.ts` while preserving `id: 'disinfodesk-v3'` and SW scope, `apps/web/metadata.json`, and `src-tauri/tauri.conf.json`) using *DisinfoDesk: The Encyclopedia*, and aligned pre-mount (`theme-bootstrap.js`) and runtime (`i18n/init.ts`, `settingsSlice.ts`, `LanguageContext.tsx`) language resolution to `explicit user preference → supported browser/system locale (de/en) → English fallback` with synchronized `<html lang>` and `<title>` (#225, #220, #202, #524).
- Consolidated the global Command Palette entry point to a single top-right shell button with the terminal icon (`Open command palette` / `Kommandopalette öffnen`, `>= 44px` hit target, desktop shortcut hint, and `Ctrl+K` / `Cmd+K`), retiring duplicate triggers from page headers, the sidebar, and the mobile navigation sheet, and enforced application-wide intentional text-entry focus by removing unconditional search-input mount auto-focus in the Fact-Check Wizard and avoiding passive coarse-pointer text-input focus restoration on Command Palette dismissal (#474, #224, #222, #519).
- Refined the flagship **Earth Globe & Situation Report** (`/`) as an evolving visual and interaction reference (#383, #221): clamped globe hover tooltips within the canvas bounds with automatic below-marker flipping for northern-rim points and Light-mode dark-island contrast, expanded touch hit radius to a 44px diameter while keeping mouse precision, added a concentric target reticle synchronized with hover/focus in the accessible 44px place-list disclosure, unified `ConsolePanel` with the shared `#221` luminous top hairline, added `tabular-nums` alignment across telemetry/counts, and ensured reduced-motion guards settle panels, gauges, and category bars cleanly without hidden opacity or transitions.
- Refined **The Vault** (`/database`) as an evolving design and data-stewardship reference (#381, #221, #208, #509): added an explicit **Cancel edit** control and dirty-state discard confirmation across record switches, tab changes, and inspector closes, surfaced unsaved-edit status in the console header, disabled the non-applicable Visual tab while editing JSON, separated **No matching records** search states (with normalized query handling and a direct Clear search action) from empty banks, added a 44px **Select visible / Deselect visible** bulk toggle preserving off-filter selections alongside 44px card selection targets, lifted artificial inspector title clipping, formatted record byte sizes with tabular numerals, added Globe-inspired hairline top accents and reduced-motion inspector guards, and removed optimistic pre-load encryption defaults.
- *Internal:* Pinned the Tauri desktop Rust toolchain canonically to `1.100.1` (`profile = "minimal"`) in `rust-toolchain.toml`, aligned `.github/workflows/tauri-smoke.yml` and `.github/workflows/tauri.yml`, and added machine-checked Rust toolchain parity in `scripts/ci/check-docs.mjs` (#233, #187).
- *Internal:* Upgraded the localization stack as a coordinated peer-compliant pair (`i18next` `26.7.2` → `27.2.11` and `react-i18next` `17.1.13` → `18.0.3`, superseding #502), adopting i18next v27 safe language-code guards and strict interpolation typing alongside React 19 native `useSyncExternalStore` (#234).
- *Internal:* Aligned `.github/actions/setup-node-pnpm` to the verified `actions/setup-node` `v7.2.0` commit SHA (`8fccf151…`, matching `tauri.yml` and `visual-snapshots.yml`), upgraded the pinned package manager from pnpm `12.26.0` to pnpm `12.29.0` (including the 12.27–12.28 security fixes and package-manager binary integrity hashes), and removed two obsolete workspace overrides (`undici` v7, `serialize-javascript` v6) no longer present in `pnpm-lock.yaml` (#233, #234, #242).
- *Internal:* Added a lightweight, noninteractive local CodeScene CLI shift-left preflight (`scripts/ci/check-codescene.mjs`, `pnpm run check:codescene`) and refreshed repository agent skills under `.agents/skills/` for local CodeScene qualification, evolving Globe/Vault reference craft, and `#145`/`#400` scientific rubric discipline (#238, #244).
- Completed Author Library (`/authors`) Slice B under the Feather route identity (#376): upgraded the Network Graph with a deterministic reduced-motion static layout, interactive hover/focus status readouts, and a keyboard- and screen-reader-accessible profile index preserving the non-relationship shared-topic disclaimer; added consistent factual verification badges (`Sources checked` / `Unreviewed profile`) across Grid and List views, disabled 3D card mouse-tilt under Reduced Motion, and expanded view-mode toggles to 44px touch targets.
- Removed unused runtime dependencies (`react-error-boundary`, `html2canvas`), excluded unused optional `jsPDF` HTML/SVG rasterizers (`html2canvas`, `canvg`, and their transitive dependencies) via an explicit stub, and replaced `redux-undo` with a lightweight first-party typed history reducer (`apps/web/store/undoable.ts`) for the Virality Simulator—cutting bundled third-party JavaScript packages from 55 to 45 and shrinking the lazy PDF chunk and PWA precache without changing user-facing features (#237).
- Transitioned the DisinfoDesk project license to Apache-2.0 with an explicit root `NOTICE` file (#237): updated repository `LICENSE`, `package.json`, `src-tauri/Cargo.toml`, `README.md`, `Dockerfile`, bilingual privacy copy (`PRIVACY_POLICY_VERSION` bumped to `2026-12-06.1`), and the offline/desktop **Settings → System Diagnostic → Open-source licenses** viewer to expose `LICENSE-APACHE-2.0.txt` and `NOTICE.txt`, while preserving historical MIT grants for tagged release `v2.1.0` (`CITATION.cff`) and earlier and keeping third-party dependencies, SIL OFL 1.1 fonts, public-domain Natural Earth globe data, container base components, and cited sources clearly separated.
- Remastered Author Detail (`/authors/:authorId`) under the Feather route identity (#376): added an explicit generated-artwork disclosure strip with high-contrast Dark/Light portrait scrims, lightened the editorial qualification banner for Light-mode legibility, fixed the back button label to reference Author Library, surfaced clickable Archive entries mentioning each profile alongside shared-topic co-indexed profiles (with explicit non-relationship framing), and wired "Search Archive for Author" to pre-filter The Archive by the author's name.
- Generator replaces its legacy everyday-object subjects and offline specimens with twelve curated fictional research premises across six domains, expands the narrative archetypes from four to eight while preserving the existing four, separates parameter framing from rule-based text cues in the Rhetorical Mechanics Breakdown with verified media-literacy references, and preserves read compatibility for previously saved Vault satire records (#484).
- Command Palette (`Ctrl+K` / `Cmd+K`, sidebar trigger, and mobile search button) now covers all 15 application routes with bilingual DE/EN alias ranking, adds Dark/Light/System appearance and reduced-motion workspace commands, persists bounded local recent command IDs (never query text), enforces WAI-ARIA combobox/listbox semantics with focus restoration and IME/modal guards, removes the legacy hardcoded `v2.7` footer string in favor of the live app version, and eliminates modal background bleed-through across Dark and Light themes (#474).

### Fixed
- Fixed five responsive and German long-word overflow defects at compact desktop (`1024px`) viewports (#189): switched The Vault's inline Deep Inspector breakpoint to `xl` (`1280px`) so the middle record-list panel no longer crushes to ~62px, prevented Virality scenario preset buttons from clipping DE/EN labels, wrapped long German compound names in Generator subject and archetype cards, prevented Settings `ControlToggle` labels from overflowing or breaking mid-word, and wrapped Help's tab bar at `md+` so all five tabs stay visible without horizontal clipping.
- Fixed crushed, overlapping category filter buttons in Author Library on narrow/mobile viewports (#376), prevented Debunk-Bot quick-prompt chips from shrinking inside their scroll strip, fixed the live Dark-to-Light appearance transition freeze in Chromium that left sidebar links, archive card titles, and mobile header controls stuck in dark-mode colors, replaced the hardcoded dark radial vignette in `Ambience` with the theme canvas token, remapped `200`-shade editorial warnings (`yellow-200`, `amber-200`) for Light-mode readability, and corrected Media Detail's back button label to reference Media & Culture (#189).

- Restored native keyboard and assistive-technology activation for Media Culture and Author Library spotlights and cards, named the Media Culture filters, and associated Theory Lab metadata labels with their controls (#468).
- The first-run boot console reserves its panel space and reveals status lines more quickly, reducing layout shift while keeping its animated intro; failed environment checks now pause until confirmed so their warnings remain readable (#476).

## [2.1.0] - 2026-12-04

### Added

- Settings offers five execution modes for supported AI operations, with Selected Provider as the default. Local-only
  and Eco block unverified off-device inference; Heuristics Only uses deterministic methods without model inference or
  provider requests. New theory analyses record their actual engine and rule or model version ([#453]).
- The global command-search overlay ranks bundled catalog entries and user drafts with bilingual local retrieval,
  without a model request ([#451]).
- Theory analysis can use deterministic evidence assessment, and Debunk-Bot can give a bounded, bilingual offline
  research response with catalog references ([#452]).
- The Help page and theory reports expose the build commit and date to identify the running app version ([#448]).

- Generator Studio adds a fourth fictional genre — **Pirate Radio** (`BROADCAST`, complete with shortwave tuner,
  waveform bars with a calm reduced-motion fallback, and Printer Bay silhouette) — alongside curated offline fictional
  specimens for all four genres, a collapsible deterministic **Rhetorical Mechanics Breakdown** explaining framing
  devices and real-world spotting cues, watermarked Copy / `.txt` export, mobile result-first reveal, and
  provider-level `AbortSignal` cancellation for in-flight requests ([#415]).
- Catalog entries can carry sources, and the first four do: the Moon landings (NASA's LRO images of 2011), Bielefeld
  (National Geographic on the origin of the joke and the city's 2019 prize), Area 51 (the CIA history released in
  2013) and Tunguska (Chyba, Thomas and Zahnle in Nature, 1993). The theory page lists them under "Sources and further
  reading" with their kind, what each documents and the day it was read ([#370]).
- The Author Library shows living people again, one checked profile at a time: David Icke, Graham Hancock, Alex Jones,
  Bob Lazar and Andrew Wakefield. Each profile was checked against two sources on different sites, which it lists with
  the date of the check, and every statement in it is found in at least one of them; the page says that no specialist
  has reviewed it yet ([#363]).
- Four more living people, with the same rule (two sources on different sites per profile, every statement in at
  least one of them): Jacques Vallée, Whitley Strieber, Judy Mikovits and Daniele Ganser ([#369]).

### Changed

- The initial app load now defers the AI runtime and shell dialogs, and removes unused CSS. The current JavaScript and
  CSS budgets remain enforced by CI ([#427]).
- Claim assessment (`/factcheck`), Saved Analyses (`/analyses`), and Shared Records (`/shared`) add session draft
  recovery without automatic AI calls, prevent billable AI requests when switching theories after navigating back,
  add optional researcher notes, Markdown (`.md`) and clipboard summary exports, failure recovery actions (Retry,
  Settings, Archive), `https?://` link guards on AI sources, Back navigation from Export, touch- and keyboard-visible
  saved-analysis actions with inline delete confirmation, description search with filter-reset empty states, and
  cohesive responsive framing on shared links ([#426]).
- Debunk-Bot (`/chat`) adds real in-flight stream cancellation (Stop button aborting the active request and cleanly
  finalizing partial responses), disables `PDF`, `Archive Session`, and `Reset` when empty, displays the active AI
  provider (`Local` vs. `Cloud`) with a shortcut to Settings, provides three localized research starter prompts and
  localized German/English follow-up quick-action payloads, adds a Copy action on completed AI responses, and improves
  keyboard/screen-reader labels and reduced-motion behavior ([#424]).
- Settings (`/settings`) restores its side-by-side desktop 2-pane control console inside `<Card>` and upgrades category
  navigation to a WAI-ARIA `tablist`/`tab`/`tabpanel` with roving focus and arrow/Home/End keyboard support; Privacy
  (`/privacy`) now renders semantic `<h2>` section headings directly under the page `<h1>` ([#423]).
- The Vault (`/database`) removes the artificial 600 ms decryption delay, fixes the mobile inspector Close button so it
  closes in-place instead of navigating away from `/database`, disables **Delete Selected** when nothing is selected,
  fully localizes its UI and notifications in German and English, and exposes accessible `tablist`/`tab` banks and
  keyboard-focusable record cards ([#422]).
- The Help page (`/help`) now shows readable localized tab labels at all mobile widths (fixing icon-only mobile tabs),
  implements WAI-ARIA `tablist`/`tab`/`tabpanel` keyboard navigation, and converts Guide steps and Threat Matrix cards
  into semantic toggle buttons usable by touch and keyboard without mouse hover; Settings language buttons also stack
  cleanly on narrow screens with `aria-pressed` state ([#420]).
- The Dashboard places the runtime status summary (`StatusStrip`) directly below the Catalog Globe hero grid and above
  the Command Interface across mobile, tablet, and desktop viewports, keeping the Catalog Globe first in visual and DOM
  reading order while styling the status bar as a compact secondary telemetry strip ([#419]).
- The mobile bottom bar now uses six equal-width ergonomic slots — preserving Dashboard, Archive (scroll), Authors
  (feather), Media, and Generator (💀) in order — plus a sixth localized **Menu / Menü** control that opens a
  thumb-reachable modal bottom sheet exposing every route and group with keyboard focus trapping, Escape/backdrop
  dismissal, safe-area support, and reduced-motion handling, retiring the redundant top-right hamburger button ([#418]).
- The Virality Simulator (`/virality`) is remastered around a reliable DPR canvas SEIR engine (`seirEngine.ts`), fixing
  the frozen black OffscreenCanvas bug on slider/pause/mode updates and the initial `R0` formula mismatch (`0.50` →
  `4.10`). It now pairs an honest educational model notice with live SEIR population chips, Network Graph and Contagion
  Heatmap modes, a node/role legend, full slider/toolbar accessibility, reduced-motion step controls, and a 3-curve
  population chart ([#416]).
- The Threats / Consequential Narratives page is a cyber-intelligence console again, backed strictly by real catalog
  data: interactive tier count tiles, a clickable category distribution breakdown, keyword search, and tier-coloured
  dossier cards with origin years, tags and linked-entry counts, while keeping the methodology notice, alphabetical
  ordering and outcome-open AI prompts unchanged ([#413]).
- The Archive uses the scroll icon across the navigation bar, mobile bottom bar, command deck and page header, keeping
  its route, title and the five mobile destinations unchanged ([#412]).
- The Generator's output side is a printer bay: before anything is fabricated, the chosen artifact peeks out of a lit
  slot as a silhouette (the memo with its stamp, the forum thread, the tabloid's masthead) with the chosen subject as
  its headline, and a fabrication order reads out the four choices; both change with every choice. The finished text
  leaves the printer ([#411]).
- The bar at the bottom of small screens holds the five places to explore: Dashboard, Archive, Authors, Media and the
  Generator with its skull; every other page stays in the menu. The Author Library has its feather again and Virality
  its pulse, the original's icons, also on the command deck ([#390]).
- Every page opens with the console header of the original again, remastered: a glass panel with a lit edge, a
  drifting oscilloscope trace, the page's address decoding itself above the title, the icon in its tile, the title in
  display capitals and the real connection state, where the original showed "ONLINE" whatever the state ([#365]).
- The atmosphere is back behind every page: a fine grid, a vignette and three slowly breathing lights. The navigation is
  glass again, with a lit edge, the globe in its tile, console labels and a glowing mark on the current page; the bars
  on small screens, the offline notice and the loading rings follow ([#353]).
- The start page is the Situation Report of the original console again, with real data only: the catalog as a turning
  sphere, one point per entry coloured by its danger level; the share rated severe; the categories; the state of the app
  (connection, provider, whether a key is stored, version); the command deck to every part of the app; and a ticker of
  the catalog's titles. Invented values of the original (uplink, latency, load, DEFCON) stay gone ([#357]).
- The globe of the Situation Report is an Earth again, more beautiful than the original's: the continents as glowing
  points (Natural Earth, public domain, bundled), a lit atmosphere, a translucent sea through which the far side
  shimmers, and a dotted graticule. Entries glow and pulse at the places that their own texts name (24, checked by a
  test); arcs with travelling lights join related entries; the entries without one place circle in orbit. Pointing at
  a place shows the entry, a click opens it, and a list links every place. The original placed its points at invented
  coordinates and loaded its map from Wikimedia ([#358]).

### Fixed

- Mobile updates the What's New modal at 320px and narrow-card layouts no longer overflow their containers ([#450]).
- Theory result reuse now follows the claim and execution inputs, including language, model settings, catalog tags and
  origin year. A result for an earlier claim or catalog revision cannot replace the current one ([#428], [#453]).
- The catalog uses dated wording for events that had been described as current. An unreviewed author profile was
  removed from the living-person catalogue ([#414], [#447]).
- Help names the danger levels as the catalog shows them, from Harmless to Threat to Democracy, and explains
  that they are the authors' estimates of reach without a documented method, not validated harm ratings. FAQ
  answers open to their full length on small screens instead of being cut off ([#417]).
- The Generator works with keyboard and touch: it no longer waits for mouse movement to fill an entropy bar, which
  never fed the result. The field is the skull's reactor now, play that changes nothing. While the provider writes, the
  log tells its jokes in both languages, names the provider it waits for, and lets you cancel. Failures (including
  failed regenerations) show their reason and a retry while marking any retained previous artifact; a second click no
  longer sends a second request; reset or cancel drops a late answer; finished artifacts persist their format and
  generation parameters across reloads and save those exact parameters under collision-resistant Vault IDs ([#399]).
- Erich von Däniken died in January 2026; his profile is no longer listed as a living person's, and it now names
  his 1970 conviction for fraud and his sources. Andrew Wakefield was born in 1956, not 1957 ([#363]).
- The archive reads its entries' danger levels again: "Active threats" and every card looked for the words "High" and
  "Extreme", which no entry uses, so the count was always 0 and every badge was green. The badges now have one colour
  per level and their full name ("Threat to Democracy" was cut to "Threat"). The card beside the count said "ONLINE"
  whatever the state; it shows the connection now ([#366]).
- Text colours apply again: global rules outside Tailwind's layers forced every paragraph, list item and span to one grey
  and overrode the sizes of headings, so accents never showed, and the satire's newspaper printed its body text light
  grey on white paper ([#353]).
- Coloured text reads at 4.5:1 or more on the dark cards: the violet accent is one step lighter, and five labels of the
  chat, the help, the settings and the editor that were too faint are brighter. A test now measures every text colour
  of the components the way axe does ([#353]).
- The chat's thinking indicator speaks German too; it was fixed English ([#353]).

### Known limitations

- An Ollama loopback URL identifies the first network hop only; the daemon may forward inference elsewhere.
- The chat header shows the configured provider and selected mode, not the engine used for each response after an eligible hybrid fallback.
- Desktop packages are unsigned and have no automatic updater; users install updates manually.
- Debian sorts the `2.1.0-rc.2` package after `2.1.0`. To replace that prerelease with the stable Linux package, install the downloaded `.deb` with `sudo apt-get --allow-downgrades install ./DisinfoDesk_2.1.0_amd64.deb`.

## [2.1.0-rc.2] - 2026-12-02

Prerelease. Contains the changes of 2.1.0-rc.1, which was prepared on 2026-12-01 ([#279]) but neither tagged nor released.
Open findings are in [the system audit](docs/SYSTEM_AUDIT_2026-12-01.md).

*Upgrading from 2.0.x:* nothing that earlier versions wrote to the local database can be recovered, because it was
never stored (see Fixed).

### Security

- *Internal:* tauri 2.13 brings glib 0.22; `cargo audit` finds no vulnerable or unsound crate in the desktop app
  any more. Two Dependabot alerts remain open, both in build tools ([#339]).
- *Internal:* cross-spawn 7.1.0 fixes a command injection in build tools on Windows; CI fails if a file of the
  app is missing in the offline cache of a web build ([#316]).
- Text of users is delimited in every prompt and cannot imitate the delimiters ([#314]).
- The web app refuses to run inside other pages, which could lay something over its buttons ([#318]).
- The on-device AI brought 10 of the 13 known vulnerabilities and is gone; the content security policy no longer allows
  Hugging Face and OpenAI ([#313]).
- Most known vulnerabilities in npm packages and Rust crates are fixed ([#259], [#266]). Three Dependabot alerts are open
  as of 2026-12-01: two in build tools, one in the desktop app. Node 22.12 or newer is required.
- Every GitHub Action is pinned to a full commit, and workflow permissions are limited ([#254]).
- The container sends all security headers ([#256]).
- A shared link can no longer show any text as a statement of DisinfoDesk. Catalog entries are shown from the bundled
  data; free text exists only for own theories, behind a notice, and can no longer be exported as a report ([#292]).
- The keys that encrypt API keys and saved data can no longer be exported by scripts, unless the browser cannot store
  such keys. Existing data stays readable. The hash that claimed to detect tampering protected nothing and is gone ([#299]).
- "Delete everything" also deletes API keys, encryption keys, settings, costs and caches, and nothing of other projects
  on the same origin ([#299]).
- Errors are no longer written to storage, where they contained addresses with shared content ([#299]).
- The README and the security policy state what the encryption does not protect against ([#299]).
- The Gemini key is sent in a header instead of the URL when it is tested ([#295]).
- Four CodeQL alerts are resolved ([#78]).

### Added

- The licenses of all bundled packages, fonts and Rust crates are shipped and shown in the settings ([#282]).
- Sources state where they come from: retrieved by a search, suggested by a model, or curated ([#253]).
- Desktop packages are built, started and listed with checksums, SBOM and attestations before a draft release can
  exist; a run without a tag publishes nothing ([#278]).
- Chrome Built-in AI as a provider ([#52]).
- The privacy notice has a version; a change asks for consent again ([#67]).
- *Internal:* a system audit that replaces the assessment of June 2026 ([#284]).

### Changed

- The navigation carries its original names again: The Archive, Author Library, Debunk-Bot, Threats, Dashboard,
  The Vault, Theory Lab, 💀 Generator, Media & Culture and Virality; #331 had renamed them to sound conventional
  ([#352]).
- The first start opens with the intro console again, "DisinfoDesk OS // Boot". Its lines report the state of this
  browser (secure context, whether IndexedDB and Web Crypto are available, the archive with its real count, the AI
  uplink on demand) instead of invented system values. A button or Escape skips it; with reduced motion it shows all lines at once. The
  consent that follows takes the look of the console and still cannot be skipped ([#350]).
- The Generator carries its skull again in the navigation; it rattles when its link is pointed at or focused, unless
  motion is reduced ([#349]).
- *Internal:* development and CI run on Node 24, named once in `.node-version`. Required: Node 22 from 22.22.2, Node 24
  from 24.15, or Node 26 and later, as jsdom 30 and later need; pnpm 11.29 enforces it ([#345]).
- *Internal:* the Gemini SDK 3. The app keeps asking for the API version `v1beta`, which the Live API and
  preview models need; SDK 3 would use `v1` ([#273]).
- *Internal:* dependency updates, among them React 19.3, Redux Toolkit 2.15, recharts 3.11, vite-plugin-pwa 2,
  jsdom 31, Playwright 1.65 and ESLint 10.16 ([#340], [#342], [#344], [#347]).
- *Internal:* GitHub Actions on their current versions (Node 24); artifacts are checked against their digest when
  they are downloaded. Dependabot also updates Rust crates, waits three days like pnpm, and groups minor updates
  ([#333]).
- The web app offers a new version instead of switching to it on its own, and does not reload other tabs ([#317]).
- Opening an entry no longer sends it to an AI provider. An analysis is made on request, after the app has said where the
  text goes and that it can cost money; a stored one is shown without a request ([#331]).
- Analyses no longer presuppose a result. They list the claims, what speaks for and against them, what experts say and what
  is unknown, with a strength of the evidence that is marked as the estimate of a model. Analyses of the earlier method say
  so ([#314]).
- The chat gives reasons before a verdict, knows "documented" as a verdict, and says when an answer was cut off ([#314]).
- Sources are listed only if a search returned them ([#314]).
- Satire carries the mark "SATIRE · AI-GENERATED" in its text; pictures are asked not to look like photographs ([#314]).
- The app loads 58 % less JavaScript at the start, measured before compression: 1.04 instead of 2.48 MB. Charts, PDF
  export and the Gemini SDK are loaded when they are needed ([#301]).
- The privacy notice states what providers and GitHub receive, what the encryption does not protect against, and that
  there is no import. It asks for consent again ([#297]).
- AI models: the retired defaults are replaced by models that the providers list. Stored settings are migrated, and the
  settings show the replacement, the price with its date, and the models that the key may use ([#295]).
- Temperature is sent to Ollama only, because current cloud models refuse or ignore it. The reasoning budget became an
  effort with three levels ([#295]).
- Fonts are part of the app. Nothing is requested from third parties before consent ([#280]).
- Texts that were not reviewed independently say so ([#281]).
- *Internal:* all interface texts use i18next ([#58], [#59], [#60]).
- *Internal:* the application moved to `apps/web` in a pnpm workspace (2026-05-08, commit `a476175`).
- *Internal:* build tools: Vite 8, React Router 7, TypeScript 6, Vitest 4 ([#53], [#54], [#77]).
- *Internal:* the container image only contains nginx and the bundle that CI built ([#71]).
- *Internal:* a failed Pages deployment can be repeated ([#296]).
- *Internal:* only the newest three GitHub Pages deployment records are kept ([#258]).
- *Internal:* peer dependencies of the service worker build are declared ([#283]).
- *Internal:* many unit tests were added in June 2026 ([#61], [#62], [#65], [#69], [#70], [#75], [#80]). The coverage
  gate that those changes describe did not run in CI until [#254].

### Removed

- The "spread" of an entry, said to be based on search queries, and a danger bar that was always at 75 %. The network of
  related entries is a list of links, usable with the keyboard ([#331]).
- Invented content: a timeline that computed events for every narrative ("+ 5 years: viral threshold"), a globe with fake
  hot spots, an alarm level from the number of entries, charts and rankings of people from undocumented scores, a staged
  "deployment", and the status "online" or "classified" in page headers ([#331]).
- 31 settings without any effect, among them "Incognito", "Safety level", "Telemetry" and "Backup". "Backup now" only stored a
  date, and with "Incognito" everything was stored nevertheless; whoever used them is told ([#319]).
- Capabilities that the web app announced to the operating system without handling them: receiving shared content, opening
  files, its own link type, and a scope that covered the whole shared origin ([#317]).
- The on-device AI based on Transformers.js, which the content security policy prevented from working. Whoever had chosen
  it now has Chrome Built-in AI; a cloud provider is never chosen automatically. Failed requests are reported and no
  longer answered by a small model ([#313]).
- The "confidence" of 89 to 99 % next to every verdict in the chat. It was computed from the length of the text ([#300]).
- "Virality prediction" and "threat index" in the editor, a process id in the search, and statistics that were always
  zero ([#300]).
- Claims that were not true: signal strength, uptime and "AES-256" in the voice chat, "encrypted" in the chat header, and
  "100% SECURE", an invented activity curve, an assumed quota and a fixed version in the database ([#297]).
- 42 profiles of people who are alive, or of whom it is not known, until they have been reviewed. 28 profiles of
  deceased people remain, marked as not reviewed ([#285]).
- The "psychological profile" of people: random numbers, shown as an AI analysis ([#277]).
- Displays with random or constant values: latency, load, uptime, AI confidence, "live" feeds, trends and the global
  alert level ([#277]).
- Templated facts and influence scores about roughly 70 real people, and 24 video links that did not work ([#281]).
- The label "academic source" for titles that an AI model had merely named ([#253]).

### Fixed

- The setting "Reduced motion" stops the animations of the whole app, including the scrambling text of the Generator
  and the vault; before, only the chat followed it ([#349]).
- A page that fails says why, in the language of the app, and offers to reload ([#334]).
- The link that skips the navigation leads to the content; it led to the start page. Gray text is readable on every
  background ([#331]).
- "Examine a claim" and "Saved analyses" can be reached through the navigation, which groups all pages by purpose. Visited
  pages are no longer written to the stored log ([#331]).
- The start page shows what exists: tasks, saved analyses, and how much of the collection has references. In German, its
  number of "threats" had always been wrong ([#331]).
- The privacy notice can be read before it is accepted. Its summary no longer says that everything stays on the device:
  texts for the AI go to the chosen provider. A staged start ("Identity confirmed", "Mem: 64TB OK") and a tour that
  explained nothing are gone ([#319]).
- Two tabs that start at the same time no longer create different encryption keys for the API keys ([#299]).
- The delete button works with the keyboard, and again after a cancelled confirmation ([#299]).
- Requests to Claude, Gemini and Grok work again: they used models that no longer exist ([#295]).
- Refused and cut-off answers are named instead of being shown as answers, and a missing model is named as the cause
  ([#295]).
- Costs of models without a known price are no longer invented ([#295]).
- Data is stored. Until this change, nothing written to the local database survived a reload, in any version and on
  any platform: analyses, chats, settings, favorites and custom theories ([#257]).
- Deleting the vault is complete, reaches other open tabs, and does nothing if it is cancelled ([#257]).
- Desktop apps start: 2.0.2 requested its files under a path that the packages do not contain ([#256]); on macOS the
  icons made it crash ([#278]).
- The container serves the app under its own path and reports its health ([#256]).

### Known limitations

- The content has not been reviewed independently and contains no references. The scores for spread, danger and
  reliability have no documented method.
- How real models answer the new prompts has not been evaluated.
- Two open tabs overwrite each other's settings. An export cannot be imported again.
- On GitHub Pages, all projects of the account share one origin.
- Help, satire and some other pages still contain texts that pretend to be a control system.
- Desktop packages are not signed. There is no automatic update.
- Not tested: upgrading from 2.0.2, screen readers, Firefox and Safari.

## [2.0.2] - 2026-05-08

Released on 2026-05-08. **Defective, do not install:** the desktop apps do not start, and no data is stored. The
release was marked accordingly on 2026-12-01. Contains the changes of 2.0.1, which was never tagged.

### Changed

- The tone of 16 entries on pseudoscience and esotericism was revised (commit `154f48b`).

### Fixed

- The Tauri configuration no longer contains a key that Tauri rejects (2.0.1, commit `f18fdcf`).
- The Windows icon was regenerated with 8 bits per channel (commit `fdfa6f3`).

## [2.0.0] - 2026-05-08

Tagged on 2026-05-08. No GitHub release was published. The version number had been in the repository since
2026-03-12. The list follows the tag message and the commits; it was not checked against a running build.

### Added

- Configuration and icons for desktop apps (Windows, macOS, Linux).
- A check of age and privacy consent before any page is shown.
- AI disclaimers in fact check, analyses, viral analysis and media views.
- PNG icons for the installation prompt on Android.
- Contribution, conduct and security documents, issue and pull request templates.

### Changed

- Imported theories are validated.
- The build uses pnpm 11 ([#26]).

### Known limitations

Found later, and contrary to the tag message:

- "Satire content now persists across reloads": no version before [#257] stored anything.
- "150+ theories": the data contained 76 entries in two languages, 152 records.

## Before 2.0.0

There are no tags and no releases, so there are no version sections. The repository starts on 2025-12-03. The
version number in `package.json` was 0.0.0 from then, 1.0.0 from 2026-03-02 and 2.0.0 from 2026-03-12. Commit messages
of March 2026 describe the PWA, search and settings, tests, the Docker, Tauri and CI setup, more AI providers, and an
on-device provider. These descriptions were not verified and are not repeated here as facts. A reconstruction from the
commits is open ([#293]).

[Unreleased]: https://github.com/qnbs/DisinfoDesk/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/qnbs/DisinfoDesk/compare/v2.1.0-rc.2...v2.1.0
[2.1.0-rc.2]: https://github.com/qnbs/DisinfoDesk/compare/v2.0.2...v2.1.0-rc.2
[2.0.2]: https://github.com/qnbs/DisinfoDesk/compare/v2.0.0...v2.0.2
[2.0.0]: https://github.com/qnbs/DisinfoDesk/tree/v2.0.0
[#26]: https://github.com/qnbs/DisinfoDesk/pull/26
[#52]: https://github.com/qnbs/DisinfoDesk/pull/52
[#53]: https://github.com/qnbs/DisinfoDesk/pull/53
[#54]: https://github.com/qnbs/DisinfoDesk/pull/54
[#58]: https://github.com/qnbs/DisinfoDesk/pull/58
[#59]: https://github.com/qnbs/DisinfoDesk/pull/59
[#60]: https://github.com/qnbs/DisinfoDesk/pull/60
[#61]: https://github.com/qnbs/DisinfoDesk/pull/61
[#62]: https://github.com/qnbs/DisinfoDesk/pull/62
[#65]: https://github.com/qnbs/DisinfoDesk/pull/65
[#67]: https://github.com/qnbs/DisinfoDesk/pull/67
[#69]: https://github.com/qnbs/DisinfoDesk/pull/69
[#70]: https://github.com/qnbs/DisinfoDesk/pull/70
[#71]: https://github.com/qnbs/DisinfoDesk/pull/71
[#75]: https://github.com/qnbs/DisinfoDesk/pull/75
[#77]: https://github.com/qnbs/DisinfoDesk/pull/77
[#78]: https://github.com/qnbs/DisinfoDesk/pull/78
[#80]: https://github.com/qnbs/DisinfoDesk/pull/80
[#253]: https://github.com/qnbs/DisinfoDesk/pull/253
[#254]: https://github.com/qnbs/DisinfoDesk/pull/254
[#256]: https://github.com/qnbs/DisinfoDesk/pull/256
[#257]: https://github.com/qnbs/DisinfoDesk/pull/257
[#258]: https://github.com/qnbs/DisinfoDesk/pull/258
[#259]: https://github.com/qnbs/DisinfoDesk/pull/259
[#266]: https://github.com/qnbs/DisinfoDesk/pull/266
[#273]: https://github.com/qnbs/DisinfoDesk/pull/273
[#277]: https://github.com/qnbs/DisinfoDesk/pull/277
[#278]: https://github.com/qnbs/DisinfoDesk/pull/278
[#279]: https://github.com/qnbs/DisinfoDesk/pull/279
[#280]: https://github.com/qnbs/DisinfoDesk/pull/280
[#281]: https://github.com/qnbs/DisinfoDesk/pull/281
[#282]: https://github.com/qnbs/DisinfoDesk/pull/282
[#283]: https://github.com/qnbs/DisinfoDesk/pull/283
[#284]: https://github.com/qnbs/DisinfoDesk/pull/284
[#285]: https://github.com/qnbs/DisinfoDesk/pull/285
[#292]: https://github.com/qnbs/DisinfoDesk/pull/292
[#293]: https://github.com/qnbs/DisinfoDesk/issues/293
[#295]: https://github.com/qnbs/DisinfoDesk/pull/295
[#296]: https://github.com/qnbs/DisinfoDesk/pull/296
[#297]: https://github.com/qnbs/DisinfoDesk/pull/297
[#299]: https://github.com/qnbs/DisinfoDesk/pull/299
[#300]: https://github.com/qnbs/DisinfoDesk/pull/300
[#301]: https://github.com/qnbs/DisinfoDesk/pull/301
[#313]: https://github.com/qnbs/DisinfoDesk/pull/313
[#314]: https://github.com/qnbs/DisinfoDesk/pull/314
[#316]: https://github.com/qnbs/DisinfoDesk/pull/316
[#317]: https://github.com/qnbs/DisinfoDesk/pull/317
[#318]: https://github.com/qnbs/DisinfoDesk/pull/318
[#319]: https://github.com/qnbs/DisinfoDesk/pull/319
[#331]: https://github.com/qnbs/DisinfoDesk/pull/331
[#333]: https://github.com/qnbs/DisinfoDesk/pull/333
[#334]: https://github.com/qnbs/DisinfoDesk/pull/334
[#339]: https://github.com/qnbs/DisinfoDesk/pull/339
[#340]: https://github.com/qnbs/DisinfoDesk/pull/340
[#342]: https://github.com/qnbs/DisinfoDesk/pull/342
[#344]: https://github.com/qnbs/DisinfoDesk/pull/344
[#345]: https://github.com/qnbs/DisinfoDesk/pull/345
[#347]: https://github.com/qnbs/DisinfoDesk/pull/347
[#349]: https://github.com/qnbs/DisinfoDesk/pull/349
[#350]: https://github.com/qnbs/DisinfoDesk/pull/350
[#352]: https://github.com/qnbs/DisinfoDesk/pull/352
[#353]: https://github.com/qnbs/DisinfoDesk/pull/353
[#357]: https://github.com/qnbs/DisinfoDesk/pull/357
[#358]: https://github.com/qnbs/DisinfoDesk/pull/358
[#363]: https://github.com/qnbs/DisinfoDesk/pull/363
[#365]: https://github.com/qnbs/DisinfoDesk/pull/365
[#366]: https://github.com/qnbs/DisinfoDesk/pull/366
[#369]: https://github.com/qnbs/DisinfoDesk/pull/369
[#370]: https://github.com/qnbs/DisinfoDesk/pull/370
[#390]: https://github.com/qnbs/DisinfoDesk/pull/390
[#399]: https://github.com/qnbs/DisinfoDesk/pull/399
[#411]: https://github.com/qnbs/DisinfoDesk/pull/411
[#412]: https://github.com/qnbs/DisinfoDesk/pull/412
[#413]: https://github.com/qnbs/DisinfoDesk/pull/413
[#414]: https://github.com/qnbs/DisinfoDesk/pull/414
[#415]: https://github.com/qnbs/DisinfoDesk/pull/415
[#416]: https://github.com/qnbs/DisinfoDesk/pull/416
[#417]: https://github.com/qnbs/DisinfoDesk/pull/417
[#418]: https://github.com/qnbs/DisinfoDesk/pull/418
[#419]: https://github.com/qnbs/DisinfoDesk/pull/419
[#420]: https://github.com/qnbs/DisinfoDesk/pull/420
[#422]: https://github.com/qnbs/DisinfoDesk/pull/422
[#423]: https://github.com/qnbs/DisinfoDesk/pull/423
[#424]: https://github.com/qnbs/DisinfoDesk/pull/424
[#426]: https://github.com/qnbs/DisinfoDesk/pull/426
[#427]: https://github.com/qnbs/DisinfoDesk/pull/427
[#428]: https://github.com/qnbs/DisinfoDesk/pull/428
[#447]: https://github.com/qnbs/DisinfoDesk/pull/447
[#448]: https://github.com/qnbs/DisinfoDesk/pull/448
[#450]: https://github.com/qnbs/DisinfoDesk/pull/450
[#451]: https://github.com/qnbs/DisinfoDesk/pull/451
[#452]: https://github.com/qnbs/DisinfoDesk/pull/452

[#453]: https://github.com/qnbs/DisinfoDesk/pull/453
