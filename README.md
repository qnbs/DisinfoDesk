<!-- markdownlint-disable MD033 MD041 -->
<!-- MD033/MD041: the banner and the badge rows are HTML, before the first heading. -->

<div align="center">
<img src="apps/web/public/icons/icon-192.png" width="96" height="96" alt="Logo of DisinfoDesk: an eye in an open triangle, its pupil is a magnifying glass">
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
  <a href="https://github.com/qnbs/DisinfoDesk/releases/latest"><img src="https://img.shields.io/github/v/release/qnbs/DisinfoDesk?display_name=tag&style=for-the-badge&color=a78bfa" alt="Latest stable desktop release"></a>
  <a href="https://deepwiki.com/qnbs/DisinfoDesk"><img src="https://img.shields.io/badge/Ask-DeepWiki-1f6feb" alt="Ask DeepWiki"></a>
</p>

<p>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml/badge.svg?branch=main&amp;event=push" alt="Main-branch push CI/CD"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/tauri.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/tauri.yml/badge.svg?event=push" alt="Latest desktop tag build"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/e2e.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/e2e.yml/badge.svg?event=pull_request" alt="Latest pull request E2E"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql/badge.svg?branch=main" alt="Main-branch CodeQL"></a>
  <a href="https://app.codecov.io/gh/qnbs/DisinfoDesk"><img src="https://codecov.io/gh/qnbs/DisinfoDesk/branch/main/graph/badge.svg" alt="Coverage (Codecov)"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/qnbs/DisinfoDesk?color=06b6d4&style=flat-square" alt="Apache-2.0 license"></a>
</p>
</div>

# DisinfoDesk

> **Stable release: v2.3.1**, published 2026-12-23. Download the [desktop release and its integrity files](https://github.com/qnbs/DisinfoDesk/releases/latest) or read the [release notes](docs/releases/2.3.1.md). The GitHub Pages app and the GHCR latest image follow qualified builds of main; they can advance independently of the tagged desktop release. The app's Help page shows the version, commit and build date of the running web build.

![Current Situation Report build with the catalog globe, editorial tier gauge, category bars and desktop navigation](docs/assets/readme/situation-report.webp)

*A real English-language Chromium capture from the successful [visual snapshot run 47320817057](https://github.com/qnbs/DisinfoDesk/actions/runs/47320817057), built from the main build at [commit ca67ec2](https://github.com/qnbs/DisinfoDesk/commit/ca67ec2041aee9591f92df2e21c27787f68c2719). The globe maps catalog entries and their editorial links; the runtime status summary sits below it.*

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

The gallery preserves real Chromium captures at 1440 × 900 and 390 × 844 from the earlier Pages build at
[commit 5861af2](https://github.com/qnbs/DisinfoDesk/commit/5861af2066cb13d9b14a4eede19c51de73b60b57).
Those gallery images are historical visual references; only the Situation Report above is a capture from the
v2.1.0-era main build. The [visual snapshots workflow](.github/workflows/visual-snapshots.yml) captures selected
routes and records motion on desktop and mobile, including a reduced-motion run.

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
| OpenRouter | Sign in from Settings (web app) or [OpenRouter Keys](https://openrouter.ai/settings/keys) | Cloud text, chat, media analysis, theory enhancement and satire generation with a choice of many models. OpenRouter passes the input on to the host of the model. |
| Ollama | Run [Ollama](https://ollama.com/) and configure its endpoint and a pulled model. | Text, chat, theory enhancement and satire generation through the configured endpoint. |
| Chrome Built-in | Use a browser with the Chrome Prompt API and check model availability in Settings. | Browser-native text tasks when a compatible model is installed. A download starts only from the explicit Settings action. |

An Ollama loopback address such as `localhost` describes the first connection hop. The Ollama daemon can forward
inference elsewhere. LAN and remote endpoints send requests off the device. Browser CORS and deployment policy
also affect whether an endpoint can be reached.

With a stored key, the model picker loads the current model list from the cloud provider when you open it; Ollama
is asked when you request it. The [checked-in model catalog](apps/web/config/aiModels.ts) supplies the defaults and
prices and is used while no list is available. A listed model is subject to provider access, compatibility and availability. Requests to a cloud
provider may incur charges on your account. Image generation and live voice need Google Gemini, media analysis
needs Google Gemini or OpenRouter. Unsupported operation and mode combinations report that they are unavailable.

With OpenRouter, a fixed free model is preset. The app never changes to another model, host or provider by itself.
Requests demand a host that, according to OpenRouter, does not collect inputs for training; Settings can demand hosts
that store nothing, or allow all. Settings show an estimate and an optional monthly limit for this browser. Results
name the model, the host and the reported cost. The app cannot read the balance of an OpenRouter account.

A first-party OpenAI provider is not included; its roadmap issue remains open. OpenRouter is on `main` and not yet part of a
release.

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
live voice sends microphone audio after browser permission. Opening the model settings and
saving a key contact the provider's model list, without inference. Follow provider terms and review what you submit.

| What | Where and how |
| --- | --- |
| Analyses, chats, custom records and settings | IndexedDB in the active browser profile or desktop WebView. Vault records use compression and AES-GCM. |
| API keys | A separate encrypted IndexedDB KeyVault. It uses a non-extractable wrapping key where the browser supports storing one. |
| Settings export | Readable JSON under **Settings → Data Sovereignty**. It excludes the separate API KeyVault and image-blob store. Saved theory records can contain image data or URLs in their fields. Review the file before sharing it. The same page reads the file back in: it shows what would be new, then adds only missing analyses, chats, satire, own entries and favorites. Existing records, settings, API keys and image blobs are never changed or restored. |
| Archive user-theory export | The Archive separately imports and exports user-created theories as validated JSON. This does not restore the rest of the profile, saved analyses, API keys or image blobs. |
| Deletion | **Delete everything** clears app data, settings, keys and caches. Review the shared-cache limits before using it. |

Other Pages projects under `qnbs.github.io` share the origin. Scripts on that origin and people with access to
your browser profile can use the stored data and keys. Desktop and a separately hosted container have their own
origins. [Security policy and storage limits](SECURITY.md)

The settings migration moves persisted state from schema v6 to v7 and defaults a missing or invalid execution mode
to **Selected Provider**. No point-in-time restore or general rollback path has been qualified. Keep an export
outside the app before changing versions if you need a readable reference copy. The Settings database dump cannot be
restored; the Archive's theory export can be imported as user theories only. Do not assume an older desktop version
can read newer persisted data.

## Install, update and uninstall

| Way | Status | Notes |
| --- | --- | --- |
| **Web / PWA** | [Open the continuously deployed app](https://qnbs.github.io/DisinfoDesk/) | This is the production build of main, deployed only after its CI, E2E and Tauri smoke gates pass. It is not tied to the stable desktop tag. Install from the browser menu where supported. The first visit needs a connection; after the app shell and catalog are cached, supported local features work offline. Cloud providers and external sources need a connection. |
| **Desktop (Tauri 2)** | [Stable v2.3.1 release](https://github.com/qnbs/DisinfoDesk/releases/latest) | Download the exact asset for your platform from the table below. Installers are unsigned, macOS packages are not notarized, and there is no automatic updater. |
| **GHCR container** | [ghcr.io/qnbs/disinfodesk:latest](https://github.com/qnbs/DisinfoDesk/pkgs/container/disinfodesk) | A multi-architecture image for linux/amd64 and linux/arm64, published from qualified main builds. The moving latest tag is not a versioned stable release. |
| **Build a local container** | `pnpm run build:root && docker compose up --build` | Builds the root-path web bundle and local image; nginx listens on port 8080 and adds HTTP security headers unavailable from GitHub Pages. This command does not pull the GHCR image. |

### Stable desktop and web assets

The published [v2.3.1 release](https://github.com/qnbs/DisinfoDesk/releases/tag/v2.3.1) contains:

| Platform or purpose | Exact asset |
| --- | --- |
| Linux x64, Debian / Ubuntu | [DisinfoDesk_2.3.1_amd64.deb](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/DisinfoDesk_2.3.1_amd64.deb) |
| Linux x64, AppImage | [DisinfoDesk_2.3.1_amd64.AppImage](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/DisinfoDesk_2.3.1_amd64.AppImage) |
| Windows x64, NSIS installer | [DisinfoDesk_2.3.1_x64-setup.exe](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/DisinfoDesk_2.3.1_x64-setup.exe) |
| macOS Apple silicon | [DisinfoDesk_2.3.1_aarch64.dmg](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/DisinfoDesk_2.3.1_aarch64.dmg) |
| macOS Intel | [DisinfoDesk_2.3.1_x64.dmg](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/DisinfoDesk_2.3.1_x64.dmg) |
| Self-hosted root-path web bundle | [DisinfoDesk_2.3.1_web-root.tar.gz](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/DisinfoDesk_2.3.1_web-root.tar.gz) |
| Integrity and dependency files | [SHA256SUMS](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/SHA256SUMS), [JavaScript SPDX SBOM](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/sbom-javascript.spdx.json), [Rust SPDX SBOM](https://github.com/qnbs/DisinfoDesk/releases/download/v2.3.1/sbom-rust.spdx.json) |

Install the Debian package with `sudo apt install ./DisinfoDesk_2.3.1_amd64.deb`. The AppImage requires the FUSE 2
compatibility library at runtime (`libfuse2` on older Debian/Ubuntu releases, `libfuse2t64` on Ubuntu 24.04); install
the matching package if needed, then make the file executable and launch it. If FUSE 2 is unavailable, use the DEB
package. Run the Windows NSIS installer; on macOS, open the matching DMG and install the app from it. The
qualification matrix records which install and start paths were smoke-tested for each platform.

The nine-asset release includes SHA-256 checksums, SPDX 2.3 SBOMs for JavaScript and Rust dependencies, and a
GitHub-verified SLSA v1 artifact attestation covering the published asset digests. The v2.3.1 source tag is signed,
but desktop installers remain unsigned and macOS packages are not notarized. Checking the checksums verifies file integrity;
the attestation check verifies its GitHub workflow provenance. These controls do not sign installers for an
operating system. On a system with GitHub CLI and GNU Coreutils:

```bash
gh release download v2.3.1 --repo qnbs/DisinfoDesk --dir ./release-v2.3.1
cd ./release-v2.3.1
sha256sum --check --strict SHA256SUMS
gh attestation verify DisinfoDesk_2.3.1_x64-setup.exe --repo qnbs/DisinfoDesk
```

The sample verifies the full asset set and the Windows installer attestation. Substitute the exact filename for your
platform in the attestation command. The GitHub release page is the authority for currently downloadable files.

### Upgrade and rollback limits

The browser rehearsal for v2.3.1 upgrades invented profiles from v2.3.0, v2.2.0, v2.1.0 and v2.1.0-rc.2: settings, a favorite,
a chat, an analysis and a stored key are kept. The Linux package is installed over all four versions in the manual run
of [`tauri.yml`](.github/workflows/tauri.yml). In-place upgrades are not tested on Windows or macOS, where the packages
are only installed or mounted and started. The stored formats are those of v2.2.0 (settings 8, chat 4). Upgrades from
v2.0.x are not qualified: the v2.0.2 desktop packages do not start, and earlier 2.0.x builds did not persist records.

For the PWA, open the live app online and accept its offered service-worker update when available. Desktop updates
are manual: download and verify the next installer for your platform. No automatic desktop updater or qualified
rollback/restore path is provided. For uninstall, remove the PWA through the browser or use the OS uninstall flow.
Remove AppImage or standalone macOS app files directly. Use **Delete everything** before uninstalling only if you
intend to erase local data; export first if you need a readable copy, bearing in mind its backup limits above.

### GHCR image, provenance and platform coverage

The main workflow publishes [ghcr.io/qnbs/disinfodesk:latest](https://github.com/qnbs/DisinfoDesk/pkgs/container/disinfodesk)
after the CI, E2E and Tauri smoke gates pass. To run it locally:

```bash
docker run --rm --publish 8080:8080 ghcr.io/qnbs/disinfodesk:latest
```

Its OCI manifest advertises linux/amd64 and linux/arm64, with commit
and version labels. Pin a verified image digest in production rather than relying on the moving latest tag. The
image serves the root-path PWA through non-root nginx on port 8080 and includes a container healthcheck and response
security headers. The Docker smoke job exercises linux/amd64; it does not claim an arm64 runtime smoke.

Each qualified main build embeds a BuildKit SLSA v1 provenance statement and SPDX SBOM for each platform image in
the OCI index. Their in-toto subjects are the per-platform manifest digests, not the multi-architecture index
digest. The workflow also publishes GitHub-signed SLSA build provenance for the exact OCI index digest to GitHub
and GHCR. Verify it against the immutable digest (not a moving tag) with GitHub CLI, authenticated to GHCR:

```bash
gh attestation verify oci://ghcr.io/qnbs/disinfodesk@sha256:<index-digest> \
  --repo qnbs/DisinfoDesk \
  --signer-workflow qnbs/DisinfoDesk/.github/workflows/ci-cd.yml
```

Images published before this workflow change retain their BuildKit attestations but do not have the additional
GitHub-signed index attestation. Syft inventories packages detected in the final image; this is not the
source-level JavaScript/Rust dependency inventory. Those separate SPDX SBOMs belong to the desktop/web release
assets, not the container OCI index.

If offline use fails, open the exact app URL online and let the service worker finish installing.
For AI errors, check the selected model, credentials or local endpoint in Settings. Clearing site data
also clears local work. [Support and reporting](SUPPORT.md)

## Architecture

```text
apps/web/           the application (React 19, TypeScript 7, Vite 8)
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

- **Providers behind one seam.** Gemini lives in `services/geminiService.ts`; xAI, Anthropic, OpenRouter and Ollama in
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

Use Node 26.15.1 as pinned in [`.node-version`](.node-version); the declared supported range is
`^22.22.2 || ^24.15.0 || ^26.15.1`. Corepack uses the exact pnpm version `12.29.0` pinned in
[`package.json`](package.json). Node 25 and newer do not bundle Corepack; if `corepack` is unavailable,
follow [`CONTRIBUTING.md` §2](CONTRIBUTING.md#2-environment--toolchain) to install its userland shim, then run
`corepack enable` if the `pnpm` command is unavailable.

```bash
git clone https://github.com/qnbs/DisinfoDesk.git
cd DisinfoDesk
corepack enable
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
| `pnpm run typecheck` / `pnpm run typecheck:tests` | Strict application and test TypeScript checks |
| `pnpm run test:ci` | Vitest, single run without coverage |
| `pnpm run test:coverage` | Vitest with coverage; enforces the CI coverage thresholds |
| `pnpm run test:e2e` | Playwright against the production preview. Build first and run `pnpm exec playwright install chromium`. |
| `pnpm run build:analyze` | Bundle report |
| `pnpm run ci:local` | Local CI parity: lint, both typechecks, coverage tests, both web builds, bundle budget and offline checks. Run sequentially on low-memory machines. |
| `pnpm run lighthouse:ci` | Stage the Pages build and run Lighthouse CI with lockfile-pinned `@lhci/cli` 0.16.1, checked-in assertions, and resource budgets. |

The desktop app is built by [`tauri.yml`](.github/workflows/tauri.yml); building it locally needs Rust and the Tauri 2
system dependencies. If the local CodeScene CLI (`cs`) is installed, check touched files before and after a change
with `cs check path/to/file`, then run `cs delta main --file path/to/file --error-on-warnings` before committing.
Local analysis is targeted supporting evidence; the remote CodeScene pull-request check remains a required gate.

## Quality and releases

| Gate | Where and what it covers |
| --- | --- |
| Lint (0 warnings), app and test typechecks, unit tests with coverage thresholds, production and root-path builds, offline checks, bundle budgets and Lighthouse budgets | [`ci-cd.yml`](.github/workflows/ci-cd.yml) on pull requests targeting `main` and pushes to `main` |
| Playwright end-to-end tests on Chromium. Automated axe scans cover the dashboard, Settings and Archive main content with WCAG 2 A/AA and 2.1 A/AA rules; this is targeted automated coverage, not an accessibility certification. | [`e2e.yml`](.github/workflows/e2e.yml) |
| CodeQL analysis for TypeScript, Rust and workflow code | [GitHub default code scanning](https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql) |
| Unit coverage and test analytics | [Codecov](https://app.codecov.io/gh/qnbs/DisinfoDesk); project and patch statuses are informational, while Vitest thresholds remain the gate |
| Review-time Code Health | Required remote CodeScene pull-request analysis; locally installed `cs` can run targeted checks and branch deltas. [Example review disposition](https://github.com/qnbs/DisinfoDesk/pull/413#issuecomment-7357734176) |
| Selected route screenshots at desktop, laptop and mobile sizes in English and German, plus motion and reduced-motion recordings | [`visual-snapshots.yml`](.github/workflows/visual-snapshots.yml) |
| Manual desktop qualification: Linux x64 DEB install/start, AppImage launch and rc.2 upgrade; Windows x64 NSIS install/start; macOS ARM64 and Intel DMG mount/start | [`tauri.yml`](.github/workflows/tauri.yml) |
| Main deployment of Pages and multi-architecture GHCR after CI, E2E and Tauri smoke pass | [`ci-cd.yml`](.github/workflows/ci-cd.yml) |

Codecov's `unit` flag reports V8 LCOV for selected modules under `apps/web/services`, `store`, `utils`, `i18n` and
`config`. The configured scope excludes UI component modules, catalog data, locale JSON, type declarations, tool
configuration files (`*.config.*`), E2E code, and the listed Gemini/Chrome provider and API/store integration layers in
[`vitest.config.ts`](apps/web/vitest.config.ts). The badge is not whole-application, browser or native coverage;
Playwright and desktop checks run separately, and Codecov's JUnit test analytics does not add to the coverage
percentage. Bundle size is checked separately by the CI budget; `pnpm run build:analyze` creates a local visualizer
report, and no Codecov bundle report is configured.

The manual desktop workflow builds and smoke-tests all four platform variants without publishing. A version tag runs
the release builds and prepares a draft for integrity review before publication. Stable desktop packages are
unsigned and have no automatic updater. The published v2.3.1 release contains SHA-256 checksums, SPDX SBOMs and
GitHub-verified artifact attestations. See the [release index](https://github.com/qnbs/DisinfoDesk/releases),
[v2.3.1 release notes](docs/releases/2.3.1.md), [changelog](CHANGELOG.md),
[release checklist](docs/release_checklist.md) and [Pages/GHCR workflow](.github/workflows/ci-cd.yml).

## Documentation

| Document | For |
| --- | --- |
| [`docs/INDEX.md`](docs/INDEX.md) | The map of all documentation |
| [`docs/CANONICAL_FACTS.md`](docs/CANONICAL_FACTS.md) | Machine-checked repository, toolchain and capability facts |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Toolchain, gates, workflows |
| [`SECURITY.md`](SECURITY.md) | Threat model, limits, how to report a vulnerability |
| [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md) | Evidence, uncertainty, source provenance and corrections |
| [`docs/releases/2.3.1.md`](docs/releases/2.3.1.md) | Published stable v2.3.1 release notes and qualified limitations |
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
[Workspace](https://github.com/qnbs/DisinfoDesk/issues/402) ·
[Platform qualification for hybrid integration](https://github.com/qnbs/DisinfoDesk/issues/445)

## Support, citation and license

For questions, defects and content corrections, see [SUPPORT.md](SUPPORT.md). Contributions follow
the [contributor workflow](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md).

When citing DisinfoDesk, include the project name, the release tag or exact commit you used and its URL.
Cite original sources separately for factual claims. [Software citation metadata](CITATION.cff)

The project source code is licensed under the [Apache License, Version 2.0](LICENSE) (see [NOTICE](NOTICE) for copyright
and attribution notices; earlier releases through v2.1.0 remain available under their original MIT grant). Redistribution
under Apache-2.0 requires preserving the license and `NOTICE` file and does not grant trademark rights. Third-party
JavaScript and Rust dependencies remain under their own licenses. Globe land data is public domain from
[Natural Earth](https://www.naturalearthdata.com/). Bundled fonts use the SIL Open Font License 1.1. Container images
build on `nginx:1.30.8-alpine`, and externally cited sources remain the property of their respective rights holders.
Find the included license and notice texts in **Settings → System Diagnostic → Open-source licenses**.
