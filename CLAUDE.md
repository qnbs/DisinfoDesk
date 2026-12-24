# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

This is a **pnpm workspace monorepo** (Node `^22.22.2 || ^24.15.0 || ^26.15.1`, `.node-version` 26.15.1, pnpm 12.29.0). The application source lives in `apps/web/`. **Authoritative inventory:** [`docs/CANONICAL_FACTS.md`](docs/CANONICAL_FACTS.md) (checked by `scripts/ci/check-docs.mjs`).

```
apps/web/           # The React 19 PWA — components/, services/, store/, utils/, hooks/, data/, types/, e2e/, __tests__/
packages/ui/        # Shared theme/CSS
src-tauri/          # Tauri desktop wrapper
docs/               # INDEX.md, CANONICAL_FACTS.md, GRAPHIFY_MCP.md, INDEXEDDB.md, release_checklist.md
graphify-out/       # Committed graph artifacts (GRAPH_REPORT.md, graph.json/html); cache/ is gitignored
.cursor/rules/      # Cursor agent rules — also useful guardrails for Claude
```

The root `package.json` holds **all** scripts, dependencies, and tooling — `apps/web/package.json` does not exist. Vite, Vitest, ESLint, and the dev server all run from the repo root but operate on `apps/web/` content (see `apps/web/vite.config.ts`, `apps/web/tsconfig.json`).

## Commands

```bash
pnpm install --frozen-lockfile        # Match CI install
pnpm run dev                          # Vite dev server, port 3000, host 0.0.0.0
pnpm run build                        # Production build with CSP injection + manual chunks
pnpm run preview                      # Preview production bundle
pnpm run lint                         # ESLint — 0 warnings allowed (--max-warnings 0)
pnpm run lint:fix
pnpm run typecheck                    # tsc --noEmit (strict, app)
pnpm run test                         # Vitest watch
pnpm run test:ci                      # Vitest single run (verbose)
pnpm run test:coverage                # Vitest with v8 coverage
pnpm run test:e2e                     # Playwright (requires `pnpm exec playwright install chromium` first)
pnpm run test:e2e:ui                  # Playwright UI mode
# Run `corepack enable` once for the active Node.js prefix before these combined scripts; they invoke nested `pnpm` commands.
pnpm run ci:local                     # Local CI parity: lint + typecheck + coverage + builds + bundle/offline checks
pnpm run predeploy                    # ci:local + lighthouse:ci (gate before deploy)
pnpm run build:analyze                # Build + bundle visualizer (apps/web/dist/bundle-stats.html)
```

**Run a single Vitest file:** `pnpm exec vitest run --config ./apps/web/vitest.config.ts apps/web/__tests__/path/to/file.test.ts`
**Run a single Playwright spec:** `pnpm exec playwright test --config apps/web/playwright.config.ts apps/web/e2e/spec-name.spec.ts`

## Architecture (big picture)

### Entry & routing
`apps/web/index.tsx` → `App.tsx` → `components/Layout.tsx`. Routing is **hash-based** (`createHashRouter`) for GitHub Pages deep-link compatibility — combined with `404.html` redirect fallback and a dynamic `base` in Vite. Routes are lazy-loaded via `React.lazy()` + `Suspense`.

### State management
**Redux Toolkit** with four persistence partitions wired through `redux-persist` against an IndexedDB-backed storage adapter (`dbService.reduxStorage`):

- `rootPersistConfig` (key `root_settings`, v8) — whitelists `config`, `language`, `logs`, `activeTab`
- `theoriesPersistConfig` (key `theory_data`, v5) — whitelists `favorites`, `entitiesDe`, `entitiesEn`
- `uiPersistConfig` (key `ui_state`, v3) — whitelists `chat`, `activeFileId`
- `satirePersistConfig` (key `satire_data`, v2) — whitelists `data`, `format`, `params`

**When you add a persisted field, bump the relevant `version` and add it to `whitelist`** — see `apps/web/store/store.ts`. The `simulation` slice is wrapped in `redux-undo` (limit 50, excludes `resetParams`). RTK Query lives in `apps/web/store/api/aiApi.ts` with `fakeBaseQuery` + `queryFn` wrapping AI service calls; cache tags: `Analysis`, `Image`, `Satire`, `keepUnusedDataFor: 600`.

The appearance preference is persisted inside `settings.config`. Legacy v7 settings migrate to Dark to preserve the established interface. `disinfodesk:appearance-preference` in localStorage is only a synchronous first-paint hint; IndexedDB-backed Redux state remains authoritative and data clearing removes the prefixed hint.

Always use `useAppDispatch` / `useAppSelector` from `apps/web/store/hooks.ts`, never bare `useDispatch`/`useSelector`.

The `theoriesSlice` uses `createEntityAdapter` with **dual-language stores** (`entitiesDe`, `entitiesEn`). `syncStaticData()` (called from `Layout.tsx` on mount) replaces static theories while preserving `isUserCreated` records.

### AI provider abstraction (non-negotiable)

`AIProvider` type: `'gemini' | 'xai' | 'anthropic' | 'openrouter' | 'ollama' | 'chrome'` (`apps/web/types/state.ts`). Selection lives in `settings.aiProvider`.

- **Gemini** → `services/geminiService.ts` (uses `@google/genai` SDK). Components and slices must NEVER import `@google/genai` directly.
- **xAI / Anthropic / Ollama** → `services/aiProviderService.ts` (OpenAI-compatible for xAI/Ollama; native Messages API for Anthropic).
- **Chrome Built-in** → `services/chromeBuiltInService.ts`
- **Orchestration** → `services/aiOrchestrationService.ts` (analyze, satire, enhance by provider; images Gemini-only)
- **Chat streaming** → `services/chatRoutingService.ts` + `utils/chatFinalize.ts`
- **Cost & guardrails** → `services/aiCostService.ts`, `services/aiGuardService.ts`, `services/aiValidationSchemas.ts` (Zod).

Always wrap AI responses in try/catch and use `cleanJsonOutput()` / `flattenToString()` from `utils/aiJsonParsing.ts` for defensive parsing.

### Key management & secrets
`services/secureApiKeyService.ts` stores per-provider keys (`gemini_api_key`, `xai_api_key`, `anthropic_api_key`) AES-256-GCM encrypted in a dedicated IndexedDB **KeyVault** with SHA-256 integrity verification on the wrapping key. Format validation: Gemini=`AIza*`, xAI=`xai-*`, Anthropic=`sk-ant-*`. Ollama needs only an endpoint URL.

**No build-time API key injection. No keys in `.env`, source, or `localStorage`. Ever.**

### Storage
`services/dbService.ts` is the IndexedDB façade (implementation under `services/db/`) — handles analyses, chats, satires, app state, blobs — with **gzip (Compression Streams) + AES-GCM** encryption. It also exposes `dbService.reduxStorage` as the redux-persist adapter.

### Service Worker / PWA
Configured via `vite-plugin-pwa` in `apps/web/vite.config.ts` and `apps/web/config/pwa.ts` (`skipWaiting: false`, explicit user-consent updates via `services/appUpdate.ts`). Cache strategies:
- Images → `CacheFirst` (with TTLs)
- AI API endpoints (`generativelanguage.googleapis.com`, `api.x.ai`, `api.anthropic.com`) → `NetworkOnly` — never cache AI responses
- JS/CSS/fonts → handled by Workbox precache

CSP is injected at build time via `cspPlugin` in `apps/web/vite.config.ts` (production web builds only, from `apps/web/config/csp.ts`). Update `connect-src` and its exact-hosts test if you add a new AI provider host.

### Vendor chunking
Rolldown `codeSplitting.groups` in `apps/web/vite.config.ts` (via `apps/web/config/vendorChunks.ts`): `vendor-base`, `vendor-react`, `vendor-i18n`, `vendor-validation`, `vendor-ai`, `vendor-charts`, `vendor-pdf`. If you add a heavy dep, extend `vendorChunks.ts` — don't accidentally drag a giant lib into the entry bundle.

### Path alias
`@/*` resolves to `apps/web/` (per `apps/web/vite.config.ts` `resolve.alias`). Use it for cross-folder imports.

## Only this repository

- Work only in this repository. Other `qnbs` repositories may be read only, and only when the owner names them as a model.
- Never change or start anything there: no files, branches, pull requests, issues or workflows.
- Never touch processes, folders or worktrees of other instances on this computer.
- If something also concerns another repository, tell the owner in one sentence.

## Critical guardrails

- **Never** import `@google/genai` outside `services/geminiService.ts`.
- **Never** add a non-Gemini provider call outside `services/aiProviderService.ts`.
- **Never** read API keys from anywhere except `secureApiKeyService.ts`.
- **Never** persist a Redux field without bumping the slice's persist `version` and adding it to `whitelist`.
- **Never** break GitHub Pages: keep dynamic `base`, hash routing, and `404.html` redirect intact.
- **Never** comment out, skip, or weaken a failing test to make CI green (see `instructions.md` §6).
- **Never** commit `graphify-out/cache/` (it regrows; only the final outputs `GRAPH_REPORT.md`, `graph.json`, `graph.html` ship).
- **Never** remove a catalog entry or propose its removal; only the owner decides that, on the owner's own initiative. Missing sources, a low danger level or overlap are no reasons (`docs/CONTENT_SCHEMA.md`).
- **Never** reuse the ID of a removed entry (`apps/web/data/retiredEntries.ts`).
- File size target: **200–700 lines**. Split larger files along domain boundaries (`.cursor/rules/200-architecture-limits.mdc`).

## Testing notes

- Mock all network and AI providers in unit tests — no live calls.
- For bug fixes, add a regression test that would have caught it.
- E2E specs live in `apps/web/e2e/`; unit tests in `apps/web/__tests__/`.
- App typecheck (`apps/web/tsconfig.json`) excludes `__tests__` and `e2e`; see `CONTRIBUTING.md` for test typecheck configuration.

## Adding a new page

1. `App.tsx` — add a lazy import + route.
2. `components/layout/navigation.ts` — add the page entry (icon, path, i18n key).
3. Add EN + DE strings in `apps/web/locales/{de,en}/<namespace>.json` (see `docs/I18N_MIGRATION.md`; keep parity).
4. Use primitives from `components/ui/common/` (barrel `Common.tsx`: `PageHeader`, `PageFrame`, `Button`, `Card`, `Badge`, `Skeleton`, `AIDisclaimer`).
5. Every AI-generated output surface needs an `AIDisclaimer`.

## CI/CD

See [`docs/CANONICAL_FACTS.md`](docs/CANONICAL_FACTS.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md) for the live workflow inventory. GitHub Actions: `.github/workflows/ci-cd.yml` (lint → typecheck → tests → build → Lighthouse; on `main`, runs `e2e.yml` and `tauri-smoke.yml` as release gates before Pages deploy and Docker push), `e2e.yml`, `tauri-smoke.yml`, `tauri.yml`, `pages-retention.yml`, `visual-snapshots.yml`, `graphify-graph.yml`. CodeQL runs via GitHub default setup. Lighthouse budgets in `lighthouserc.json` + `budget.json` — keep them in sync (checked by `scripts/ci/check-docs.mjs`).

For PRs, follow [`CONTRIBUTING.md` §11](CONTRIBUTING.md#11-pull-requests) and use `.github/PULL_REQUEST_TEMPLATE.md`. Wait for all applicable exact-head workflows and active reviews to finish before another push; consolidate findings, respect reviewer quotas, and resolve threads only with evidence. Qualify the exact final head, keep intensive local checks serial, and verify post-merge health.

Use relevant existing Agent Skills for each substantive work package and follow the discovery, provenance, reuse, and verification policy in [`AGENTS.md`](AGENTS.md). Skills do not override repository requirements.

## Graphify (knowledge graph)

Already integrated. Before answering cross-module "how does X relate to Y" or architecture questions, prefer:
- `graphify-out/GRAPH_REPORT.md` for god nodes / community structure
- `graphify query "<question>"`, `graphify path "<A>" "<B>"`, `graphify explain "<concept>"` over wide grep

After modifying code, run `graphify update .` (or `pnpm run graphify:update`) to keep the graph current — AST-only, no API cost. MCP server: `.cursor/mcp.json` → `scripts/graphify-mcp.sh`. Full setup in `docs/GRAPHIFY_MCP.md`.

## Reference docs

- `README.md` — user-facing feature/security overview (English-only; application UI/content is bilingual DE/EN)
- `docs/CANONICAL_FACTS.md` — single machine-checked inventory of providers, packages, workflows, toolchain, and budgets
- `CONTRIBUTING.md` — toolchain, lint/typecheck/test gates, Lighthouse, security details
- `instructions.md` — operational delivery norms (priority order: Security > Correctness > PRD > Performance/DX)
- `PRD.md` — product requirements
- `docs/INDEX.md` — central documentation map
- `.cursor/rules/` — agent guardrails (security, IndexedDB, AI providers, architecture limits, testing, MCP/PRD, Graphify)
- **Router consent:** `ConsentGuard` (`apps/web/components/ConsentGuard.tsx`) — enforces age and privacy consent before rendering visible route content; keep wired with `App.tsx` / `OnboardingTour`.

