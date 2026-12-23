# Copilot Instructions for DisinfoDesk

**Authoritative layout:** `apps/web/` (pnpm monorepo). Root holds tooling only (`package.json`, workflows, Tauri). Canonical facts: [`docs/CANONICAL_FACTS.md`](../docs/CANONICAL_FACTS.md). See also [`CLAUDE.md`](../CLAUDE.md) and [`AGENTS.md`](../AGENTS.md).

## Architecture Overview

- **Entry:** `apps/web/index.tsx` → `App.tsx` → `components/Layout.tsx`
- **Routing:** Hash-based (`createHashRouter`) for GitHub Pages; dynamic Vite `base`; `404.html` redirect fallback
- **State:** Redux Toolkit + `redux-persist` via `apps/web/services/dbService.ts` (`reduxStorage` adapter)
- **i18n:** i18next — strings in `apps/web/locales/{de,en}/*.json` (26 namespaces); see `docs/I18N_MIGRATION.md`
- **Storage:** IndexedDB facade `apps/web/services/db/` (compression, crypto, core) re-exported as `dbService.ts`

## Critical Boundaries (Non-Negotiable)

- **No `@google/genai` outside** `apps/web/services/geminiService.ts`
- **Multi-provider AI:** `AIProvider` = `'gemini' | 'xai' | 'anthropic' | 'openrouter' | 'ollama' | 'chrome'` (`apps/web/types/state.ts`)
  - Gemini → `geminiService.ts`
  - xAI / Anthropic / OpenRouter / Ollama → `aiProviderService.ts`
  - Chrome Built-in AI → `chromeBuiltInService.ts`
  - Orchestration (analyze/satire/enhance routing) → `aiOrchestrationService.ts`
  - Chat streaming → `chatRoutingService.ts`
- **No build-time API keys** — runtime KeyVault only (`secureApiKeyService.ts`, AES-256-GCM)
- **Persist whitelist:** bump `version` + add field in `apps/web/store/store.ts` when persisting new Redux fields

## Redux Persist Partitions

| Key | Version | Whitelist highlights |
| --- | --- | --- |
| `root_settings` | v6 | `config`, `language`, `logs`, `activeTab` |
| `theory_data` | v5 | `favorites`, `entitiesDe`, `entitiesEn` |
| `ui_state` | v3 | `chat`, `activeFileId` |
| `satire_data` | v2 | `data`, `format`, `params` |

Use `useAppDispatch` / `useAppSelector` from `apps/web/store/hooks.ts`.

## AI & Security

- Validate AI output with Zod in `aiValidationSchemas.ts`; guard prompts in `aiGuardService.ts`
- Parse JSON via `cleanJsonOutput()` / `flattenToString()` from `apps/web/utils/aiJsonParsing.ts`
- Model defaults SSoT: `apps/web/config/aiModels.ts`
- CSP injected at build time in `apps/web/vite.config.ts` — update `connect-src` for new API hosts

## Adding a New Page

1. Lazy route in `apps/web/App.tsx`
2. `NavItem` in `components/Layout.tsx`
3. EN + DE strings in `apps/web/locales/{de,en}/<namespace>.json` (+ parity test)
4. UI primitives from `components/ui/common/` (barrel `Common.tsx`)
5. `AIDisclaimer` on every AI-generated surface
6. `ConsentGuard` must remain wired for age/privacy consent

## Build & Test

```bash
pnpm install --frozen-lockfile
pnpm run lint          # ESLint --max-warnings 0
pnpm run typecheck
pnpm run test:ci     # CI adds --coverage
pnpm run build       # output: apps/web/dist/
pnpm run test:e2e    # Playwright — config: apps/web/playwright.config.ts
```

For PR qualification, follow [`CONTRIBUTING.md` §11](../CONTRIBUTING.md#11-pull-requests) and [`PULL_REQUEST_TEMPLATE.md`](PULL_REQUEST_TEMPLATE.md). Required checks must pass on the final head SHA; review all comment surfaces, use serial resource-aware local verification, and keep public evidence private-data-free.

**Vendor code splitting** (`vite.config.ts` → `build.rolldownOptions.output.codeSplitting`): `vendor-react`, `vendor-ai`, `vendor-charts`, `vendor-pdf`

**PWA:** `vite-plugin-pwa` + Workbox — AI API routes **NetworkOnly** (never cache responses)

**Lighthouse:** blocking gate in CI (`predeploy` + workflow); mobile profile via `formFactor`

## File Organization (apps/web/)

| Path | Role |
| --- | --- |
| `services/geminiService.ts` | Gemini SDK only |
| `services/aiProviderService.ts` | xAI / Anthropic / OpenRouter / Ollama |
| `services/aiOrchestrationService.ts` | Provider-routed theory/satire/enhance |
| `services/chatRoutingService.ts` | Dr. Veritas streaming |
| `services/db/` | IndexedDB, compression, encryption |
| `components/settings/` | Settings UI (split from monolith) |
| `utils/theoryCatalog.ts` | Static theory categories / danger levels |
| `i18n/` | init, buildResources, translate, useDomainTranslation |

## Graphify

See `docs/GRAPHIFY_MCP.md`. Do not commit `graphify-out/cache/`.
