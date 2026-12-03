# Canonical Repository Facts

Single machine-checked reference for runtime architecture, toolchain, workflows, and workspace facts. Agent instruction files (`AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`) link here instead of duplicating volatile inventories. Verified by `scripts/ci/check-docs.mjs` and `apps/web/__tests__/docs/docsDrift.test.ts`.

## Runtime & Toolchain

| Fact | Value | Source of Truth |
| --- | --- | --- |
| Node (CI) | `24` | `.node-version` |
| Node (devEngines.runtime) | `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | `package.json` |
| Package manager | `pnpm@11.29.0` | `package.json` (`packageManager`) |
| Workspace packages | `packages/ui` | `packages/` |
| Primary app | `apps/web/` | root `package.json` |
| Desktop shell | `src-tauri/` | `src-tauri/Cargo.toml` |
| Root `README.md` | English-only (application UI/content is bilingual DE/EN) | `README.md` |

## AI Providers

- `AIProvider` union (`apps/web/types/state.ts`): `'gemini' | 'xai' | 'anthropic' | 'ollama' | 'chrome'` (5 providers).
- On-device Transformers.js / `local` provider was removed (owner decision D-2).

## Localization

- Locales: `apps/web/locales/de/` and `apps/web/locales/en/`.
- Namespace count: `26` JSON files per locale.

## Persistence Partitions (`apps/web/store/store.ts`)

| Key | Version | Whitelist |
| --- | --- | --- |
| `root_settings` | `6` | `config`, `language`, `logs`, `activeTab` |
| `theory_data` | `5` | `favorites`, `entitiesDe`, `entitiesEn` |
| `ui_state` | `3` | `chat`, `activeFileId` |
| `satire_data` | `2` | `data`, `format`, `params` |

## Vendor Chunks (`apps/web/config/vendorChunks.ts`)

- `vendor-base`, `vendor-react`, `vendor-i18n`, `vendor-validation`, `vendor-ai`, `vendor-charts`, `vendor-pdf`

## GitHub Workflows (`.github/workflows/`)

- `ci-cd.yml`
- `e2e.yml`
- `graphify-graph.yml`
- `pages-retention.yml`
- `tauri-smoke.yml`
- `tauri.yml`
- `visual-snapshots.yml`

CodeQL runs via GitHub default setup (`Analyze (actions)`, `Analyze (javascript-typescript)`, `Analyze (rust)`) — there is no `.github/workflows/codeql.yml` file.
