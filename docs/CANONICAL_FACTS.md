# Canonical Repository Facts

Single machine-checked reference for runtime architecture, toolchain, workflows, and workspace facts. Agent instruction files (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`) link here instead of duplicating volatile inventories. Verified by `scripts/ci/check-docs.mjs` and `apps/web/__tests__/docs/docsDrift.test.ts`.

## Runtime & Toolchain

| Fact | Value | Source of Truth |
| --- | --- | --- |
| Node (CI) | `26.15.1` | `.node-version` |
| Node (devEngines.runtime) | `^22.22.2 \|\| ^24.15.0 \|\| ^26.15.1` | `package.json` |
| Package manager | `pnpm@12.29.0` | `package.json` (`packageManager`) |
| Rust (desktop shell) | `1.100.1` | `rust-toolchain.toml` |
| TypeScript compilers | Native `typescript@7.0.2` as `typescript7`; `@typescript/typescript6@6.0.2` as `typescript` for the legacy Compiler API | `package.json` |
| Workspace packages | `packages/ui` | `packages/` |
| Primary app | `apps/web/` | root `package.json` |
| Desktop shell | `src-tauri/` | `src-tauri/Cargo.toml` |
| Root `README.md` | English-only (application UI/content is bilingual DE/EN) | `README.md` |

## AI Providers

- `AIProvider` union (`apps/web/types/state.ts`): `'gemini' | 'xai' | 'anthropic' | 'openrouter' | 'ollama' | 'chrome'` (6 providers).
- On-device Transformers.js / `local` provider was removed (owner decision D-2).

## AI Execution Policy

| Fact | Value | Source of Truth |
| --- | --- | --- |
| Execution modes | `selected-provider`, `opt-in-hybrid`, `local-only`, `eco`, `heuristics-only` | `apps/web/services/hybrid/types.ts` |
| Default mode | `selected-provider` | `apps/web/config/system.ts` |
| Offline lexical retrieval | Bilingual BM25+ over bundled catalog records and user drafts; no model inference | `apps/web/services/hybrid/localRetrieval.ts` |
| Deterministic theory and chat methods | Registered only for supported theory-analysis and chat tasks | `apps/web/services/hybrid/heuristicRegistry.ts` |
| Ollama locality | Loopback identifies the first hop; the daemon may forward inference. Local-only and Eco block unverified Ollama inference. | `apps/web/services/hybrid/executionPlan.ts`, ADR-0012 §5 |
| New theory provenance | Stores actual engine, mode, provider, model or rule version, source IDs, and input/configuration cache identity | `apps/web/services/aiOrchestrationService.ts`, `apps/web/types/state.ts` |

The operation-by-mode capability matrix and fallback rules are documented in
[`docs/adr/ADR-0012-local-first-hybrid-intelligence.md`](adr/ADR-0012-local-first-hybrid-intelligence.md) §5.
Unsupported operations return an unavailable result. They do not gain model or network capabilities through a mode
change.

## Localization

- Locales: `apps/web/locales/de/` and `apps/web/locales/en/`.
- Namespace count: `26` JSON files per locale.

## Persistence Partitions (`apps/web/store/store.ts`)

| Key | Version | Whitelist |
| --- | --- | --- |
| `root_settings` | `8` | `config`, `language`, `logs`, `activeTab` |
| `theory_data` | `5` | `favorites`, `entitiesDe`, `entitiesEn` |
| `ui_state` | `4` | `chat`, `activeFileId` |
| `satire_data` | `2` | `data`, `format`, `params` |

## Vendor Chunks (`apps/web/config/vendorChunks.ts`)

- `vendor-base`, `vendor-react`, `vendor-i18n`, `vendor-validation`, `vendor-ai`, `vendor-charts`, `vendor-pdf`

## GitHub Workflows (`.github/workflows/`)

- `ci-cd.yml`
- `dependency-audit.yml`
- `e2e.yml`
- `graphify-graph.yml`
- `pages-retention.yml`
- `release-upgrade.yml`
- `snyk.yml`
- `tauri-smoke.yml`
- `tauri.yml`
- `visual-snapshots.yml`

CodeQL runs via GitHub default setup (`Analyze (actions)`, `Analyze (javascript-typescript)`, `Analyze (rust)`) — there is no `.github/workflows/codeql.yml` file.

## Desktop Distribution

- `tauri.yml` builds and smoke-tests Linux x64 `.deb` and `.AppImage`, Windows x64 setup `.exe`, macOS x64 and ARM64 `.dmg`, and a root-path web archive. The current workflow has no OS code-signing credentials configured.
- `release-upgrade.yml` rehearses the upgrade of browser profiles from v2.1.0-rc.2, v2.1.0, v2.2.0 and v2.3.0 without publishing. It runs manually on main and on pull requests changing the rehearsal workflow, fixtures, tests or Playwright configuration.
- A tag build prepares a draft release with SHA-256 checksums, JavaScript and Rust SPDX SBOMs, and provenance attestations. Manual workflow dispatch publishes nothing.
- Tauri automatic updates are not configured. Desktop users install the next release manually after checking its package and release notes.
