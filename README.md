<!-- markdownlint-disable MD033 MD041 -->
<!-- MD033/MD041: Absichtlich HTML-Banner und ASCII-Header vor der ersten Markdown-Überschrift -->

<div align="center">
<pre>
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
░ ╔════════════════════════════════════════════════════════════════════════════════╗ ░
░ ║ ░▒▓█  D I S I N F O D E S K  ·  M E D I A  L I T E R A C Y  H U B  █▓▒░    ║ ░
░ ╚════════════════════════════════════════════════════════════════════════════════╝ ░
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
</pre>
</div>

<p align="center">
  <a href="#-english">🇬🇧 English</a> · <a href="#-deutsch">🇩🇪 Deutsch</a>
</p>

<p align="center">
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/ci-cd.yml/badge.svg?branch=main" alt="CI/CD"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/e2e.yml"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/e2e.yml/badge.svg?branch=main" alt="E2E"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql"><img src="https://github.com/qnbs/DisinfoDesk/actions/workflows/github-code-scanning/codeql/badge.svg?branch=main" alt="CodeQL"></a>
  <a href="https://app.codecov.io/gh/qnbs/DisinfoDesk"><img src="https://codecov.io/gh/qnbs/DisinfoDesk/branch/main/graph/badge.svg" alt="Coverage (Codecov)"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/blob/main/LICENSE"><img src="https://img.shields.io/github/license/qnbs/DisinfoDesk?color=00e5ff&style=flat-square" alt="MIT"></a>
  <a href="https://github.com/qnbs/DisinfoDesk/releases"><img src="https://img.shields.io/github/v/release/qnbs/DisinfoDesk?include_prereleases&style=flat-square&color=00e5ff" alt="Release"></a>
  <img src="https://img.shields.io/badge/pnpm-11-f69220?style=flat-square&logo=pnpm" alt="pnpm 11">
  <img src="https://img.shields.io/badge/React-19-00d8ff?style=flat-square&logo=react" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178c6?style=flat-square&logo=typescript" alt="TypeScript 6.0">
  <img src="https://img.shields.io/badge/Vite-8.x-646cff?style=flat-square&logo=vite" alt="Vite 8.x">
  <img src="https://img.shields.io/badge/Tailwind-4.x-06b6d4?style=flat-square&logo=tailwindcss" alt="Tailwind 4.x">
  <img src="https://img.shields.io/badge/PWA-Offline--Ready-ff6f00?style=flat-square" alt="PWA">
  <img src="https://img.shields.io/badge/Tauri-Desktop-24c8db?style=flat-square&logo=tauri" alt="Tauri">
</p>

<p align="center">
  <a href="https://qnbs.github.io/DisinfoDesk/"><img src="https://img.shields.io/badge/▶_Try_it_now-Live_Demo-00e5ff?style=for-the-badge" alt="Try it now"></a>
</p>

---

# 🇬🇧 English

## What is DisinfoDesk?

A **Progressive Web App** for analyzing disinformation, conspiracy theories, and dangerous narratives using multi-provider AI. Built as an offline-first SPA with client-side encryption and zero server-side storage.

**[▶ Live app (development build) →](https://qnbs.github.io/DisinfoDesk/)** · **[Releases](https://github.com/qnbs/DisinfoDesk/releases)**

> **Status: in development, not production-ready.** The source is public and `main` is deployed continuously; neither is a product launch or a statement about the scientific quality of the content, whose independent review has only begun ([#135](https://github.com/qnbs/DisinfoDesk/issues/135)). Do not use release 2.0.2: its desktop builds are defective. Newer desktop packages are unsigned prereleases. AI answers can be wrong and can name sources that do not exist.

### Table of Contents

- [Features](#features)
- [Security Architecture](#security-architecture)
- [Tech Stack](#tech-stack)
- [AI Provider Setup](#ai-provider-setup)
- [Quick Start](#quick-start)
- [Commands](#commands)
- [Project Structure](#project-structure)
- [Build Optimizations](#build-optimizations)
- [Deployment](#deployment)
- [Contributing](#contributing) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security Policy](SECURITY.md)
- [License](#license)

> **Screenshots** are tracked separately in [#screenshots](https://github.com/qnbs/DisinfoDesk/issues?q=label%3Ascreenshots) — coming in v2.0.x. The live demo above is the canonical visual reference until then.

### Features

| Category | Highlights |
| --- | --- |
| **Analysis** | 76 hand-curated conspiracy theories across 5 categories, dual-language (EN/DE), custom theory editor, fact-check wizard with PDF export |
| **AI Providers** | Google Gemini, xAI Grok, Anthropic Claude, Ollama (local LLMs), Chrome Built-in AI (Gemini Nano) |
| **Chat** | Context-aware debunk chat with Dr. Veritas AI, streaming responses, conversation history, live sessions |
| **Simulation** | Real-time virality simulation via Web Workers, force-directed network graph (D3.js), undo/redo timeline (50 frames) |
| **Media Library** | 20+ media references (films, books, series, games) with reliability scoring; 28 author profiles (deceased people only; profiles of living people are hidden until reviewed) with network visualization |
| **Satire Lab** | AI-powered satirical content generator with classified/darknet/tabloid output formats |
| **Security** | AES-256-GCM encryption with non-exportable keys ([limits](SECURITY.md)), CSP, age-gate, AI disclaimers, privacy policy |
| **PWA** | Service Worker with tiered cache strategies, installable, offline-first, responsive mobile-first UI |

### Security Architecture

DisinfoDesk implements defense-in-depth security:

| Layer | Implementation |
| --- | --- |
| **API Key Encryption** | AES-256-GCM via Web Crypto in a separate IndexedDB database; the encryption key cannot be exported by scripts if the browser can store such keys. Scripts of the same origin could still use it. On GitHub Pages, other projects of the same account share the origin ([details](SECURITY.md)) |
| **CSP (Production)** | Strict Content Security Policy injected at build time via Vite plugin |
| **Permissions Policy** | Container image only: camera, geolocation and payment APIs disabled, microphone limited to voice chat |
| **HTTP Headers** | Container image: X-Frame-Options DENY, X-Content-Type-Options nosniff, strict referrer. GitHub Pages cannot send custom headers; there the app refuses to run inside other pages |
| **Age Verification** | Mandatory age-gate (16+) during onboarding — cannot be skipped |
| **Privacy Consent** | Mandatory privacy policy acceptance before first use |
| **AI Disclaimers** | Every AI-generated response includes a bilingual disclaimer (education-only, verify independently) |
| **Data Storage** | 100% client-side — no cookies, no localStorage for sensitive data, no trackers, no analytics |
| **Input Validation** | Per-provider API key format validation (Gemini=`AIza*`, xAI=`xai-*`, Anthropic=`sk-ant-*`) |

### Tech Stack

React 19 · TypeScript 6 · Vite 8.x (Rolldown) · Tailwind CSS 4.x · Redux Toolkit (RTK Query, redux-persist, redux-undo) · IndexedDB (Web Crypto, Compression Streams) · i18next · Web Workers · D3.js · Recharts · Playwright · Vitest

### AI Provider Setup

| Provider | Key Format | Where to get | Models |
| --- | --- | --- | --- |
| **Google Gemini** | `AIza...` | [Google AI Studio](https://aistudio.google.com/apikey) | gemini-3.8-flash, gemini-4-hydrogen, gemini-3.5-flash-lite |
| **xAI Grok** | `xai-...` | [xAI Console](https://console.x.ai/) | grok-4.3, grok-4.7 |
| **Anthropic Claude** | `sk-ant-...` | [Anthropic Console](https://console.anthropic.com/) | claude-sonnet-5-5, claude-opus-5-5, claude-haiku-5-5 |
| **Ollama (Local)** | No key needed | [ollama.com](https://ollama.com/) | llama3.2, mistral, gemma2, phi3 |
| **Chrome Built-in AI** | No key needed | Chrome 138+ with flags | Gemini Nano (on-device) |

All keys are stored encrypted (AES-256-GCM) in a separate IndexedDB database, never in source code, `.env` or localStorage. What this does not protect against is described in [SECURITY.md](SECURITY.md).

### Prerequisites

| Requirement | Detail |
| --- | --- |
| **Node.js** | 24 (`.node-version`); also accepted: Node 22 from 22.22.2, Node 24 from 24.15, Node 26 and later (see `package.json` → `devEngines`) |
| **Package manager** | **pnpm 11.x** (`packageManager` field — enable Corepack: `corepack enable`) |
| **Install** | `pnpm install --frozen-lockfile` (same as CI) |

Full contributor workflow, `tsconfig.json` rationale, Lighthouse budgets, and CI matrix: **[`CONTRIBUTING.md`](CONTRIBUTING.md)**.

### Quick Start

```bash
git clone https://github.com/qnbs/DisinfoDesk.git
cd DisinfoDesk
pnpm install --frozen-lockfile
pnpm run dev        # → http://localhost:3000
```

Configure your AI provider API key in **Settings → General or Privacy**.

### Documentation & AI workspace

| Resource | Description |
| --- | --- |
| [**CONTRIBUTING.md**](CONTRIBUTING.md) | Toolchain, TypeScript/Lighthouse/CI, security, Graphify |
| [**docs/INDEX.md**](docs/INDEX.md) | Central documentation map |
| [**docs/GRAPHIFY_MCP.md**](docs/GRAPHIFY_MCP.md) | Knowledge graph & Cursor MCP (`pnpm run graphify:update`) |
| [**instructions.md**](instructions.md) | Operational delivery norms |
| [**docs/I18N_MIGRATION.md**](docs/I18N_MIGRATION.md) | i18next namespaces, parity tests, contributor workflow |
| [**docs/SYSTEM_AUDIT_2026-06-02.md**](docs/SYSTEM_AUDIT_2026-06-02.md) | Current audit, backlog, verification gates |
| [**AGENTS.md**](AGENTS.md) | Cursor Cloud / agent quickstart |
| [**CLAUDE.md**](CLAUDE.md) | Claude Code architecture & guardrails |

### Commands

```bash
pnpm run dev          # Dev server (Vite HMR, port 3000)
pnpm run build        # Production build (manual chunks, CSP injection)
pnpm run preview      # Preview production build
pnpm run lint         # ESLint (0 warnings allowed)
pnpm run typecheck    # TypeScript strict check
pnpm run test:ci      # Unit tests (Vitest)
pnpm run test:e2e     # E2E tests (Playwright)
pnpm run graphify:update   # Refresh graphify-out/ (requires graphify CLI)
```

### Project Structure

Die Web-App liegt unter **`apps/web/`**; Root enthält Repo-Tooling (`package.json`, Workflows, Tauri):

```text
DisinfoDesk/
├── apps/web/
│   ├── components/        # Routen & UI (+ ConsentGuard, OnboardingTour, …)
│   ├── services/          # Gemini, Provider-Abstraktion, DB, Keys, Export
│   ├── store/             # Redux, persist/Migrationen, RTK Query
│   ├── data/             # Kuratierte Theorien-/Medien-Daten + STYLE_GUIDE.md
│   ├── i18n/, locales/    # i18next (24 namespaces)
│   ├── hooks/, config/, contexts/, workers/, types/
│   ├── e2e/, __tests__/
│   ├── vite.config.ts
│   └── index.html / index.tsx
├── packages/              # Workspace-Stubs (z. B. Theme/AI-Core)
├── src-tauri/             # Desktop-Build
├── graphify-out/           # Knowledge-Graph Artefakte (cache/ ignorieren)
├── docs/
└── .github/workflows/
```

### Build Optimizations

| Topic | Detail |
| --- | --- |
| **Vendor code splitting** | Rolldown `codeSplitting.groups` from `config/vendorChunks.ts` — vendor-react, vendor-i18n, vendor-validation, vendor-base, vendor-ai, vendor-charts, vendor-pdf |
| **Lazy routes** | 20+ routes via `React.lazy()` + `Suspense` |
| **Tree shaking** | Vite + SWC dead-code elimination |
| **Assets** | Gzip/Brotli compression; image caching (Cache-First, 120 entries, 60-day TTL) |
| **CSS** | Tailwind CSS v4 (`@tailwindcss/vite`) |

### Deployment

Automated via GitHub Actions CI/CD pipeline:

| Step | Detail |
| --- | --- |
| 1. Lint | ESLint (**fail on warnings**, `--max-warnings 0`) |
| 2. Typecheck | `tsc --noEmit` (**blocking** on failure) |
| 3. Tests | Vitest unit tests (coverage artifact) |
| 4. Build | Production bundle + CSP injection |
| 5. Lighthouse | LHCI on `./apps/web/dist` — **blocking**; mobile budgets in [`lighthouserc.json`](lighthouserc.json) + [`budget.json`](budget.json) |
| 6. Deploy | GitHub Pages (`main` only); Docker image push on `main` |

Workflow files: [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml), [`e2e.yml`](.github/workflows/e2e.yml), CodeQL default setup (repository settings, extended suite), [`tauri.yml`](.github/workflows/tauri.yml); optional manual graph: [`graphify-graph.yml`](.github/workflows/graphify-graph.yml).

### Contributing

See **[`CONTRIBUTING.md`](CONTRIBUTING.md)** for the full workflow (`tsconfig`/Lighthouse budgets, CI, Graphify, security). Short version:

1. Fork → feature branch (`feat/...`, `fix/...`, …) → focused commits
2. `pnpm run lint && pnpm run typecheck && pnpm run test:ci` (und bei UI-Flows `pnpm run test:e2e`)
3. PR with [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, etc.)

For dataset contributions (new theories, bias reports, tone fixes), see **[`apps/web/data/STYLE_GUIDE.md`](apps/web/data/STYLE_GUIDE.md)**.

Project governance: [Code of Conduct](CODE_OF_CONDUCT.md) · [Security Policy](SECURITY.md)

### License

[MIT](LICENSE)

---

# 🇩🇪 Deutsch

## Was ist DisinfoDesk?

Eine **Progressive Web App** zur Analyse von Desinformation, Verschwörungstheorien und gefährlichen Narrativen mithilfe mehrerer KI-Anbieter. Offline-first SPA mit clientseitiger Verschlüsselung und ohne serverseitige Datenspeicherung.

**[▶ App (Entwicklungsstand) →](https://qnbs.github.io/DisinfoDesk/)** · **[Veröffentlichungen](https://github.com/qnbs/DisinfoDesk/releases)**

> **Status: in Entwicklung, nicht produktionsreif.** Der Quelltext ist öffentlich und `main` wird laufend ausgeliefert; beides ist weder ein Produktstart noch eine Aussage über die wissenschaftliche Qualität der Inhalte, deren unabhängige Prüfung erst begonnen hat ([#135](https://github.com/qnbs/DisinfoDesk/issues/135)). Version 2.0.2 bitte nicht verwenden: Ihre Desktop-Pakete sind fehlerhaft. Neuere Desktop-Pakete sind nicht signierte Vorabversionen. KI-Antworten können falsch sein und Quellen nennen, die es nicht gibt.

### Funktionen

| Kategorie | Highlights |
| --- | --- |
| **Analyse** | 76 hand-kuratierte Verschwörungstheorien in 5 Kategorien, zweisprachig (EN/DE), eigener Theorie-Editor, Faktencheck-Assistent mit PDF-Export |
| **KI-Anbieter** | Google Gemini, xAI Grok, Anthropic Claude, Ollama (lokale LLMs), Chrome Built-in AI (Gemini Nano) |
| **Chat** | Kontextbezogener Debunk-Chat mit Dr. Veritas KI, Streaming-Antworten, Konversationsverlauf, Live-Sessions |
| **Simulation** | Echtzeit-Viralitätssimulation über Web Workers, Force-Directed-Graph (D3.js), Undo/Redo (50 Frames) |
| **Medienbibliothek** | 20+ Medien-Referenzen (Filme, Bücher, Serien, Spiele) mit Zuverlässigkeitsbewertung; 28 Autorenprofile (nur Verstorbene; Profile lebender Personen sind bis zur Prüfung ausgeblendet) mit Netzwerk-Visualisierung |
| **Satire-Labor** | KI-gestützter satirischer Content-Generator mit Classified/Darknet/Tabloid-Formaten |
| **Sicherheit** | AES-256-GCM-Verschlüsselung mit nicht exportierbaren Schlüsseln ([Grenzen](SECURITY.md)), CSP, Age-Gate, KI-Disclaimer, Datenschutzerklärung |
| **PWA** | Service Worker mit gestaffelten Cache-Strategien, installierbar, offline-first, responsives Mobile-First-UI |

### Sicherheitsarchitektur

| Schicht | Implementierung |
| --- | --- |
| **API-Key-Verschlüsselung** | AES-256-GCM mit Web Crypto in einer eigenen IndexedDB-Datenbank; Skripte können den Schlüssel nicht exportieren, sofern der Browser solche Schlüssel speichern kann. Skripte desselben Ursprungs könnten ihn aber benutzen. Auf GitHub Pages teilen sich andere Projekte desselben Kontos den Ursprung ([Details](SECURITY.md)) |
| **CSP (Produktion)** | Strikte Content Security Policy, Build-Time-Injection via Vite-Plugin |
| **Permissions Policy** | Nur Container-Image: Kamera, Geolocation und Payment-APIs deaktiviert, Mikrofon nur für den Sprach-Chat |
| **HTTP-Header** | Container-Image: X-Frame-Options DENY, X-Content-Type-Options nosniff, strikter Referrer. GitHub Pages kann keine eigenen Header senden; dort verweigert die App den Betrieb innerhalb anderer Seiten |
| **Altersverifikation** | Obligatorisches Age-Gate (16+) im Onboarding — nicht überspringbar |
| **Datenschutz-Zustimmung** | Obligatorische Akzeptanz der Datenschutzerklärung vor erster Nutzung |
| **KI-Disclaimer** | Jede KI-generierte Antwort enthält einen zweisprachigen Haftungsausschluss |
| **Datenspeicherung** | 100% clientseitig — keine Cookies, kein localStorage für sensible Daten, keine Tracker |
| **Eingabevalidierung** | API-Key-Formate je Anbieter (Gemini=`AIza*`, xAI=`xai-*`, Anthropic=`sk-ant-*`) |

### Technologie-Stack

React 19 · TypeScript 6 · Vite 8.x (Rolldown) · Tailwind CSS 4.x · Redux Toolkit (RTK Query, redux-persist, redux-undo) · IndexedDB (Web Crypto, Compression Streams) · i18next · Web Workers · D3.js · Recharts · Playwright · Vitest

### KI-Anbieter einrichten

| Anbieter | Key-Format | Bezugsquelle | Modelle |
| --- | --- | --- | --- |
| **Google Gemini** | `AIza...` | [Google AI Studio](https://aistudio.google.com/apikey) | gemini-3.8-flash, gemini-4-hydrogen, gemini-3.5-flash-lite |
| **xAI Grok** | `xai-...` | [xAI Console](https://console.x.ai/) | grok-4.3, grok-4.7 |
| **Anthropic Claude** | `sk-ant-...` | [Anthropic Console](https://console.anthropic.com/) | claude-sonnet-5-5, claude-opus-5-5, claude-haiku-5-5 |
| **Ollama (Lokal)** | Kein Key nötig | [ollama.com](https://ollama.com/) | llama3.2, mistral, gemma2, phi3 |
| **Chrome Built-in AI** | Kein Key nötig | Chrome 138+ mit Flags | Gemini Nano (On-Device) |

Alle Keys werden verschlüsselt (AES-256-GCM) in einer eigenen IndexedDB-Datenbank gespeichert. Wovor das nicht schützt, steht in [SECURITY.md](SECURITY.md).

### Voraussetzungen

| Anforderung | Detail |
| --- | --- |
| **Node.js** | 24 (`.node-version`); ebenfalls akzeptiert: Node 22 ab 22.22.2, Node 24 ab 24.15, Node 26 und neuer (siehe `package.json` → `devEngines`) |
| **Paketmanager** | **pnpm 11.x** (`packageManager` — Corepack: `corepack enable`) |
| **Installation** | `pnpm install --frozen-lockfile` (wie CI) |

Ausführlicher Ablauf für Mitwirkende: **[`CONTRIBUTING.md`](CONTRIBUTING.md)**.

### Schnellstart

```bash
git clone https://github.com/qnbs/DisinfoDesk.git
cd DisinfoDesk
pnpm install --frozen-lockfile
pnpm run dev        # → http://localhost:3000
```

KI-Anbieter-API-Key unter **Einstellungen → Allgemein oder Datenschutz** konfigurieren.

### Dokumentation & KI-Workspace

| Ressource | Beschreibung |
| --- | --- |
| [**CONTRIBUTING.md**](CONTRIBUTING.md) | Toolchain, TypeScript/Lighthouse/CI, Sicherheit, Graphify |
| [**docs/INDEX.md**](docs/INDEX.md) | Dokumentationsübersicht |
| [**docs/GRAPHIFY_MCP.md**](docs/GRAPHIFY_MCP.md) | Knowledge-Graph & Cursor MCP (`pnpm run graphify:update`) |
| [**instructions.md**](instructions.md) | Operative Liefernormen |
| [**docs/I18N_MIGRATION.md**](docs/I18N_MIGRATION.md) | i18next-Namespaces, Paritätstests |
| [**docs/SYSTEM_AUDIT_2026-06-02.md**](docs/SYSTEM_AUDIT_2026-06-02.md) | Aktueller Audit & Backlog |
| [**AGENTS.md**](AGENTS.md) | Cursor Cloud / Agent-Schnellstart |
| [**CLAUDE.md**](CLAUDE.md) | Claude Code Architektur |
| [**PRD.md**](PRD.md) | Produktanforderungen |

### Befehle

```bash
pnpm run dev          # Dev-Server (Vite HMR, Port 3000)
pnpm run build        # Produktions-Build (manuelle Chunks, CSP-Injection)
pnpm run preview      # Produktions-Build Vorschau
pnpm run lint         # ESLint (0 Warnungen erlaubt)
pnpm run typecheck    # TypeScript Strict-Check
pnpm run test:ci      # Unit-Tests (Vitest)
pnpm run test:e2e     # E2E-Tests (Playwright)
pnpm run graphify:update   # graphify-out/ aktualisieren (CLI graphify)
```

### Build & Bereitstellung

| Thema | Detail |
| --- | --- |
| **Vendor-Code-Splitting** | Rolldown `codeSplitting` — vendor-react, vendor-i18n, vendor-validation, vendor-base, vendor-ai, vendor-charts, vendor-pdf |
| **Lazy Routes** | 20+ Routen mit `React.lazy()` + `Suspense` |
| **CSS** | Tailwind CSS v4 (`@tailwindcss/vite`) |
| **CI/CD** | Lint → Typecheck → Tests → Build → Lighthouse → Deploy auf GitHub Pages (`main`); Docker-Push auf `main` — siehe [`.github/workflows/`](.github/workflows/) |

### Mitwirken

Ausführliche Regeln, TypeScript-/Lighthouse-Konfiguration und CI-Erwartungen: **[`CONTRIBUTING.md`](CONTRIBUTING.md)**. Kurz: dieselben Checks wie CI (`lint`, `typecheck`, `test:ci`), keine Secrets, PRs mit Conventional Commits.

### Lizenz

[MIT](LICENSE)

---

<p align="center"><sub>DisinfoDesk – Media Literacy Research & Analysis Hub</sub></p>
