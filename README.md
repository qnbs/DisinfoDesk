<!-- markdownlint-disable MD033 MD041 -->
<!-- MD033/MD041: the banner and the badge rows are HTML, before the first heading. -->

<div align="center">
<pre>
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
░ ╔══════════════════════════════════════════════════════════════════════════════╗ ░
░ ║ ░▒▓█   D I S I N F O D E S K   //   N A R R A T I V E   I N T E L L I G E N C E ║ ░
░ ╚══════════════════════════════════════════════════════════════════════════════╝ ░
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
</pre>

<strong>A local-first research console for conspiracy narratives, disinformation and media literacy.</strong>

Trace a claim through history, culture and evidence. Explore how it spreads, then see the same tricks of framing at work in a fictional artifact from the Generator.

<p>
  <a href="https://qnbs.github.io/DisinfoDesk/"><img src="https://img.shields.io/badge/▶_Open-the_live_app-00e5ff?style=for-the-badge" alt="Open the live app"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/releases/tag/v2.1.0-rc.2"><img src="https://img.shields.io/badge/Desktop-2.1.0--rc.2_prerelease-a78bfa?style=for-the-badge" alt="Desktop prerelease 2.1.0-rc.2"></a>
  <a href="https://deepwiki.com/qnbs/DisinfoDesk"><img src="https://img.shields.io/badge/Ask-DeepWiki-1f6feb" alt="Ask DeepWiki"></a>
</p>

<p>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml/badge.svg?branch=main" alt="CI/CD"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/e2e.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/e2e.yml/badge.svg?branch=main" alt="E2E"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql/badge.svg?branch=main" alt="CodeQL"></a>
  <a href="https://app.codecov.io/gh/qnbs/DisinfoDesk"><img src="https://codecov.io/gh/qnbs/DisinfoDesk/branch/main/graph/badge.svg" alt="Coverage (Codecov)"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/qnbs/DisinfoDesk?color=06b6d4&style=flat-square" alt="MIT licence"></a>
</p>
</div>

# DisinfoDesk

> **In development.** GitHub Pages serves a pre-release preview: the production build of `main`, published after the [deployment workflow](https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml) succeeds. Desktop downloads are built from tags. Use the unsigned [2.1.0-rc.2 prerelease](https://github.com/qnbs/DisinfoDesk/releases/tag/v2.1.0-rc.2) for desktop testing. The desktop builds in 2.0.2, currently marked *Latest*, are defective. [Stable release work](https://github.com/qnbs/DisinfoDesk/issues/241)

![Situation Report with the catalog globe, editorial tier gauge, category bars and desktop navigation](docs/assets/readme/situation-report.webp)

*The Situation Report on [Pages commit `5861af2`](https://github.com/qnbs/DisinfoDesk/commit/5861af2066cb13d9b14a4eede19c51de73b60b57),
shown with the German interface and reduced motion. The globe maps catalog entries and their editorial links, with the runtime status summary placed below it.*

## Contents

- [What DisinfoDesk is](#what-disinfodesk-is)
- [A tour of the console](#a-tour-of-the-console)
- [Screenshots](#screenshots)
- [Evidence, uncertainty and fiction](#evidence-uncertainty-and-fiction)
- [AI providers](#ai-providers)
- [Data and privacy](#data-and-privacy)
- [Install, update and uninstall](#install-update-and-uninstall)
- [Architecture](#architecture)
- [Development](#development)
- [Quality and releases](#quality-and-releases)
- [Documentation](#documentation)
- [Roadmap](#roadmap)
- [Support, citation and license](#support-citation-and-license)

## What DisinfoDesk is

DisinfoDesk is a research and infotainment environment about the stories people tell to explain the world: conspiracy
narratives, hoaxes, myths, propaganda and the media that carry them. It treats them as subjects of inquiry: where a
narrative came from, what it borrows from history, psychology and politics, why it spreads, what the evidence says and
what remains open.

The Welcome Agent Intro Console opens onto a Situation Report with a turning Earth, a command deck and linked
dossiers. The dossiers connect narratives with relevant people, media and sources. The app is available in English
and German.

The app runs in your browser or the desktop shell without a DisinfoDesk account. Reading the catalog, exploring the
globe and working with your local records are available without an AI key.

## A tour of the console

| Surface | What it does |
| --- | --- |
| **Welcome Agent Intro Console** | A skippable terminal sequence reports browser and catalog state. The first-use briefing includes language choice, age confirmation (16+) and privacy acceptance. |
| **Dashboard / Situation Report** | The catalog globe, tier and category summaries, a status strip, recent saves, and a command deck with the playful **Fabricator** shortcut to the Generator. |
| **Catalog globe** | Open entries by pointing and clicking, tapping, or using the list below the globe. Points represent places named in entries, arcs show catalog relationships and entries without a single location orbit the Earth. |
| **The Archive** | Search and filter narrative dossiers, explore related entries, read editorial references where available and request claim-and-evidence analysis using the selected execution mode. |
| **Threats / Consequential Narratives Console** | Browse entries marked high or extreme in the catalog. Tier tiles and category bars filter dossiers, alongside keyword search. Counts come from the catalog and its classifications are editorial. |
| **Author Library** | Explore profiles and their catalog connections. Published profiles of living people include editorial source checks. |
| **Media & Culture** | Films, series, books and games that use or examine conspiracy motifs. |
| **Examine a claim** | A step-by-step claim assessment using the selected provider or a supported deterministic method, ending in a report with execution provenance that you can export. |
| **Debunk-Bot** | A conversation with *Dr. Veritas*, a sceptical research assistant. The selected mode can use a provider or bounded offline retrieval and deterministic methods; streaming is available when supported. Sessions can be saved. |
| **Virality Simulator** | Explore how parameters affect spread in an interactive DPR canvas SEIR network simulation with Network Graph and Contagion Heatmap modes, scenario presets, a 3-curve population chart, explicit reduced-motion step controls, and an honest educational model notice. |
| **💀 Generator** | Select a subject, archetype, distortion level and one of four fictional formats (**Leaked Memo**, **Forum Rant**, **Tabloid Article**, or **Pirate Radio Broadcast**) in the Generator Studio. The Printer Bay previews the chosen artifact, supports offline fictional specimens without an API key, pairs output with a collapsible **Rhetorical Mechanics Breakdown** and watermarked export, and saves explicitly to the Vault. |
| **Theory Lab** | Write your own entries; they stay on your device. |
| **The Vault** | Inspect and remove saved items such as analyses, chats and satire. Settings provides a readable data export and a separate action to delete the app's local data. |

The mobile bottom bar puts Dashboard, Archive, Authors, Media, Generator and a dedicated **Menu** control in six
equal-width thumb-reachable slots. Tapping **Menu** opens a modal bottom sheet exposing every route and group with
focus trapping and safe-area support. The desktop sidebar exposes the full navigation. The app includes a
reduced-motion setting and follows the system preference for effects such as the globe and simulation.

## Screenshots

<details>
<summary>Explore the catalog, Virality Simulator, Printer Bay and mobile navigation</summary>

| The Archive | Author Library |
| --- | --- |
| ![Archive search and filters above dossier cards with titles, dates and catalog tier labels](docs/assets/readme/archive.webp) | ![Author Library category filters, a featured dossier and profile cards](docs/assets/readme/author-library.webp) |

| Consequential narratives | Media & Culture |
| --- | --- |
| ![Consequential Narratives Console with the editorial-method notice, tier tiles, category count bars and two dossier cards](docs/assets/readme/consequential-narratives.webp) | ![Media catalog with format filters, a featured television dossier and a row of catalog artwork](docs/assets/readme/media.webp) |

![Virality Simulator showing the educational model notice, R0 4.10 readout, scenario presets, DPR SEIR network graph and control dock](docs/assets/readme/virality.webp)

![Generator Studio with skull reactor and four format controls including Pirate Radio beside the Printer Bay's memo preview and fabrication order](docs/assets/readme/printer-bay.webp)

The Printer Bay is shown before generation, with the leaked-memo format selected.

<p>
  <img src="docs/assets/readme/mobile-navigation.webp" width="260" alt="Mobile Situation Report showing the catalog globe above the 6-slot Dashboard, Archive, Authors, Media, Generator and Menu bottom dock">
  <img src="docs/assets/readme/mobile-navigation-sheet.webp" width="260" alt="Thumb-reachable mobile navigation bottom sheet exposing grouped routes, search and close controls">
</p>

</details>

The gallery uses real Chromium captures at 1440 × 900 and 390 × 844 from the Pages build shown above. The
[visual snapshots workflow](.github/workflows/visual-snapshots.yml) captures selected routes and records motion
on desktop and mobile, including a reduced-motion run.

## Evidence, uncertainty and fiction

Catalog danger levels, from *Harmless* to *Threat to Democracy*, are the authors' estimates of circulation and reach.
They lack a documented grading method and are not validated harm ratings.
A source check establishes what a particular reference supports. Coverage is uneven and independent corpus review
is still open. Simulated spread is illustrative, and the Generator's artifacts and generated images are fictional
material for media literacy. AI output can omit contrary evidence or introduce inaccurate claims and references.
Read the source behind a citation before relying on it. [Evidence, provenance and corrections](docs/METHODOLOGY.md)

## AI providers

AI features are optional. Choose the provider and model under **Settings → Neural Configuration**. Enter keys in
Settings at runtime. Use the provider's own console to create a key.

| Provider | Setup | Supported work |
| --- | --- | --- |
| Google Gemini | [Google AI Studio](https://aistudio.google.com/apikey) | Cloud text and chat, media analysis, image generation and live voice. Model capabilities vary. |
| xAI Grok | [xAI Console](https://console.x.ai/) | Cloud text, chat, theory enhancement and satire generation. |
| Anthropic Claude | [Anthropic Console](https://console.anthropic.com/) | Cloud text, chat, theory enhancement and satire generation. |
| Ollama | Run [Ollama](https://ollama.com/) and configure its endpoint and a pulled model. | Text, chat, theory enhancement and satire generation through the configured endpoint. |
| Chrome Built-in | Use a browser with the Chrome Prompt API and check model availability in Settings. | Browser-native text tasks when a compatible model is installed. A download starts only from the explicit Settings action. |

An Ollama loopback address such as `localhost` describes the first connection hop. The Ollama daemon can forward
inference elsewhere. LAN and remote endpoints send requests off the device. Browser CORS and deployment policy
also affect whether an endpoint can be reached.

The model picker uses the [checked-in model catalog](apps/web/config/aiModels.ts) and available discovery
results. A listed model is subject to provider access, compatibility and availability. Requests to a cloud
provider may incur charges on your account. Media analysis, image generation and live voice use Gemini-specific
paths. Unsupported operation and mode combinations report that they are unavailable.

### Execution modes

The default is **Selected Provider**. Settings also offers four execution policies. They apply by operation, so a
provider available for theory text may not be available for media analysis, image generation or voice.

| Mode | What happens |
| --- | --- |
| **Selected Provider** | Uses the configured provider for each supported action. It does not switch automatically to another provider. |
| **Opt-in Hybrid** | Tries the configured provider first for supported theory analysis and chat. An eligible failure can use a deterministic catalog method before any response is produced. Cancellation, invalid input and a partial stream do not trigger fallback. |
| **Local Only** | Blocks cloud APIs and unverified off-device inference. Supported theory analysis and chat can use an installed browser model or deterministic catalog methods. Ollama loopback is not treated as verified on-device inference. |
| **Eco** | Prefers basic deterministic catalog methods for supported theory analysis and chat, and can use an installed browser model for other supported text tasks. It blocks off-device inference. |
| **Heuristics Only** | Uses deterministic catalog methods where available, with no model inference or provider network request. Unsupported actions report that they are unavailable. |

The global command-search overlay uses bilingual BM25+ retrieval for bundled catalog entries and user-created drafts.
The Archive page's own filters match dossier fields. Both work without model inference. Theory analysis and Debunk-Bot
can use deterministic evidence and catalog methods. These are separate from language-model inference. Local methods
can abstain when the catalog does not support an answer. Curated fictional Generator samples and procedural
illustrations are available offline.

A newly created theory analysis records its actual engine, execution mode, and model or rule version. Saved analyses
keep their original provenance when settings change. The chat header identifies the configured provider and selected
execution mode, not the engine for each response. In Opt-in Hybrid, an eligible provider failure before output can
produce a deterministic offline reply.

## Data and privacy

The app stores records locally and has no DisinfoDesk account backend or analytics. GitHub receives ordinary
connection data when you load Pages. The selected execution mode and operation determine whether a request uses a
provider, an installed browser model, a deterministic catalog method, or an unavailable result. Provider requests
send the relevant content to the configured endpoint; an Ollama daemon may forward it beyond that endpoint. Gemini
live voice sends microphone audio after browser permission. Settings discovery and key validation are explicit
configuration actions. Follow provider terms and review what you submit.

| What | Where and how |
| --- | --- |
| Analyses, chats, custom records and settings | IndexedDB in the active browser profile or desktop WebView. Vault records use compression and AES-GCM. |
| API keys | A separate encrypted IndexedDB KeyVault. It uses a non-extractable wrapping key where the browser supports storing one. |
| Export | Readable JSON under **Settings → Data Sovereignty**. It excludes the separate API KeyVault and image-blob store. Saved theory records can contain image data or URLs in their fields. Review the file before sharing it. The export currently has no restore flow. |
| Deletion | **Delete everything** clears app data, settings, keys and caches. Review the shared-cache limits before using it. |

Other Pages projects under `qnbs.github.io` share the origin. Scripts on that origin and people with access to
your browser profile can use the stored data and keys. Desktop and a separately hosted container have their own
origins. [Security policy and storage limits](SECURITY.md)

## Install, update and uninstall

| Way | Status | Notes |
| --- | --- | --- |
| **Web / PWA** | [Open the app](https://qnbs.github.io/DisinfoDesk/) | Install from the browser menu where supported. Once precached, the core catalog works offline. Cloud AI and external sources need a connection. |
| **Desktop** (Tauri 2) | [2.1.0-rc.2 prerelease](https://github.com/qnbs/DisinfoDesk/releases/tag/v2.1.0-rc.2) | Linux x64 `.deb` and `.AppImage`, Windows x64 setup `.exe`, macOS `.dmg` for Apple silicon and Intel. The installers lack OS signing and the app has no automatic updater. |
| **Container** | `pnpm run build:root && docker compose up --build` | nginx on port 8080, with security headers that GitHub Pages cannot send. |

The release includes SHA-256 checksums, build provenance and SPDX SBOMs. Download the installer for your platform and
`SHA256SUMS` to the same folder. For example, on a system with GNU Coreutils and GitHub CLI:

```bash
installer=DisinfoDesk_2.1.0-rc.2_x64-setup.exe
awk -v installer="$installer" '$2 == installer' SHA256SUMS | sha256sum --check --strict &&
  gh attestation verify "$installer" --repo qnbs/DisinfoDesk
```

Set `installer` to the exact release filename for your platform and confirm that the checksum output names that file.
Open the browser app online and accept its offered update when available. Update the desktop app by downloading
and verifying the next installer for your platform. Read the platform smoke results and limitations before
installing; verification of provenance is separate from OS trust and signing. [rc.2 release notes](docs/releases/2.1.0-rc.2.md)

To uninstall, remove the PWA through your browser or use the OS uninstall flow for desktop. For AppImage and
standalone macOS app copies, remove the app file. Use **Delete everything** before uninstalling if you also want
to remove your local records. Export readable copies first if you need them.

If offline use fails, open the exact app URL online and let the service worker finish installing.
For AI errors, check the selected model, credentials or local endpoint in Settings. Clearing site data
also clears local work. [Support and reporting](SUPPORT.md)

## Architecture

```text
apps/web/           the application (React 19, TypeScript 6, Vite 8)
  components/       routes and UI; components/dashboard/ holds the Situation Report and the globe
  services/         AI providers, IndexedDB (dbService), key vault, exports
  store/            Redux Toolkit with redux-persist on IndexedDB, migrations, RTK Query
  data/             the curated catalog, authors and media, with their style guide
  locales/          English and German resources, with key parity checked in tests
  workers/          the spread simulation
  e2e/ __tests__/   Playwright and Vitest
packages/ui/        shared theme tokens
src-tauri/          the desktop shell (Tauri 2, Rust)
scripts/            smoke tests, visual snapshots and films, data generators
docs/               audits, release notes, guides; start at docs/INDEX.md
```

Some decisions that shape the code:

- **Providers behind one seam.** Gemini lives in `services/geminiService.ts`; xAI, Anthropic and Ollama in
  `services/aiProviderService.ts`; orchestration in `services/aiOrchestrationService.ts`. Components never call a
  provider directly, and answers are parsed defensively and validated with Zod.
- **Keys only through `services/secureApiKeyService.ts`.** No keys at build time, in `.env`, in source or in `localStorage`.
- **Persistence through `services/dbService.ts`**, which also serves as redux-persist's storage; every persisted field
  is versioned and migrated.
- **Hash routing and target-specific builds.** Pages uses `/DisinfoDesk/`, the container serves a root-path
  build and Tauri bundles a desktop build without a service worker.
- **Content Security Policy.** Build targets share a policy source. The container adds HTTP headers that
  static GitHub Pages hosting cannot set.

The full rules for contributors and agents are in [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`AGENTS.md`](AGENTS.md).

## Development

Use Node 24 as pinned in [`.node-version`](.node-version). The supported Node range is
`^22.22.2 || ^24.15.0 || >=26.0.0`. Use the pnpm 11 version pinned in [`package.json`](package.json)
and enable Corepack first if pnpm is unavailable.

```bash
git clone https://github.com/qnbs/DisinfoDesk.git
cd DisinfoDesk
pnpm install --frozen-lockfile
pnpm run dev            # http://localhost:3000/DisinfoDesk/
```

| Command | What it does |
| --- | --- |
| `pnpm run dev` | Development server |
| `pnpm run build` | Production build for GitHub Pages (CSP injected) |
| `pnpm run preview` | Serve the built Pages app at `http://localhost:4173/DisinfoDesk/` |
| `pnpm run build:root` / `pnpm run docker:build` | Build for a root path / build the container image |
| `pnpm run dev:desktop` / `pnpm run build:desktop` | Web part of the desktop app |
| `pnpm run lint` | ESLint, no warnings allowed |
| `pnpm run typecheck` | TypeScript, strict |
| `pnpm run test:ci` | Vitest, single run without coverage |
| `pnpm run test:coverage` | Vitest with coverage; enforces the coverage thresholds, as CI does |
| `pnpm run test:e2e` | Playwright against the production preview. Build first and run `pnpm exec playwright install chromium`. |
| `pnpm run build:analyze` | Bundle report |

The desktop app is built by [`tauri.yml`](.github/workflows/tauri.yml); building it locally needs Rust and the Tauri 2
system dependencies.

## Quality and releases

| Gate | Where |
| --- | --- |
| Lint (0 warnings), typecheck, unit tests with coverage thresholds, production build, Lighthouse budgets | [`ci-cd.yml`](.github/workflows/ci-cd.yml) on pull requests targeting `main` and pushes to `main` |
| End-to-end tests, including axe accessibility checks | [`e2e.yml`](.github/workflows/e2e.yml) |
| CodeQL for TypeScript, Rust and the workflows | [GitHub default code scanning](https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql) |
| Coverage and test analytics | [Codecov](https://app.codecov.io/gh/qnbs/DisinfoDesk), informational; the Vitest thresholds stay the gate |
| Review-time code health | CodeScene PR checks. [Example review disposition](https://github.com/qnbs/DisinfoDesk/pull/413#issuecomment-7357734176) |
| Selected route screenshots at desktop, laptop and mobile sizes in DE/EN, plus motion and reduced-motion recordings | [`visual-snapshots.yml`](.github/workflows/visual-snapshots.yml) |
| Desktop builds with install, start and restart checks on Linux and Windows | [`tauri.yml`](.github/workflows/tauri.yml) |

The desktop workflow builds and smoke-tests every supported platform when run manually, then publishes nothing.
A version tag runs the same builds and prepares a draft release for review. The current desktop packages are unsigned
and the app has no automatic updater. Published desktop releases include SHA-256 checksums, SPDX SBOMs and build
provenance attestations. Use the [release index](https://github.com/qnbs/DisinfoDesk/releases), the
[changelog](CHANGELOG.md), the [release checklist](docs/release_checklist.md) and the
[Pages deployment workflow](.github/workflows/ci-cd.yml) for current status.

## Documentation

| Document | For |
| --- | --- |
| [`docs/INDEX.md`](docs/INDEX.md) | The map of all documentation |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Toolchain, gates, workflows |
| [`SECURITY.md`](SECURITY.md) | Threat model, limits, how to report a vulnerability |
| [`docs/SYSTEM_AUDIT_2026-12-01.md`](docs/SYSTEM_AUDIT_2026-12-01.md) | Dated technical audit and work packages |
| [`docs/CREATIVE_AUDIT_2026-12-02.md`](docs/CREATIVE_AUDIT_2026-12-02.md) | What the console looked like, what was flattened, what returns |
| [`docs/I18N_MIGRATION.md`](docs/I18N_MIGRATION.md) | How the translations are organised |
| [DeepWiki](https://deepwiki.com/qnbs/DisinfoDesk) | Derived code documentation. Check current repository source, configuration and audit receipts for authoritative details. |

## Roadmap

The [whole-app maturation programme](https://github.com/qnbs/DisinfoDesk/issues/302) tracks route remasters.
Generator Studio ([#415](https://github.com/qnbs/DisinfoDesk/pull/415)), the Virality Simulator remaster
([#416](https://github.com/qnbs/DisinfoDesk/pull/416)), the 6-slot mobile bottom-sheet navigation
([#418](https://github.com/qnbs/DisinfoDesk/pull/418)) and Dashboard status placement
([#419](https://github.com/qnbs/DisinfoDesk/pull/419)) are merged. Hybrid Intelligence now includes shared execution
policy, bilingual BM25+ retrieval, deterministic theory assessment, guided offline chat and settings controls
([#449](https://github.com/qnbs/DisinfoDesk/pull/449), [#451](https://github.com/qnbs/DisinfoDesk/pull/451),
[#452](https://github.com/qnbs/DisinfoDesk/pull/452), [#453](https://github.com/qnbs/DisinfoDesk/pull/453)). Remaining
route remasters, source curation, first-class OpenAI and OpenRouter, and the Living Knowledge Workspace are open work.
[Source curation](https://github.com/qnbs/DisinfoDesk/issues/368) ·
[OpenAI](https://github.com/qnbs/DisinfoDesk/issues/397) · [OpenRouter](https://github.com/qnbs/DisinfoDesk/issues/320) ·
[Workspace](https://github.com/qnbs/DisinfoDesk/issues/402)

## Support, citation and license

For questions, defects and content corrections, see [SUPPORT.md](SUPPORT.md). Contributions follow
the [contributor workflow](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md).

When citing DisinfoDesk, include the project name, the release tag or exact commit you used and its URL.
Cite original sources separately for factual claims. [Software citation metadata](CITATION.cff)

The code is licensed under [MIT](LICENSE). Globe land data is public domain from
[Natural Earth](https://www.naturalearthdata.com/). Bundled fonts use the SIL Open Font License.
Find the included notices in **Settings → System Diagnostic → Open-source licenses**.
