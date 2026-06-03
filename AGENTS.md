# AGENTS.md

Guidance for AI agents working in this repository. See also `CLAUDE.md` and `CONTRIBUTING.md`.

## Cursor Cloud specific instructions

### Product scope

Single primary runnable product: **DisinfoDesk PWA** (`apps/web/`). No in-repo backend; IndexedDB + optional external AI APIs (user-provided keys in KeyVault). **Tauri** (`src-tauri/`) and **Docker** (`Dockerfile`) are optional and not required for web dev/E2E.

### Services (what to run)

| Service | When | URL |
| --- | --- | --- |
| **Vite dev** | Interactive development | `http://localhost:3000/DisinfoDesk/` — `pnpm run dev` |
| **Vite preview** | Production smoke / Playwright | `http://localhost:4173/DisinfoDesk/` — `pnpm run build` then `pnpm run preview` |
| **Playwright `webServer`** | E2E only | Starts preview automatically when running `pnpm run test:e2e` |

`packages/ui` and `packages/ai-core` are bundled by Vite — no separate dev processes.

### Toolchain

- **Node** ≥ 22.11 (`package.json` → `devEngines.runtime`)
- **pnpm** 11.x via Corepack: `corepack enable` (once per VM if needed)
- Install: `pnpm install --frozen-lockfile` from repo root (all scripts live in root `package.json`)

### Standard verification commands

See `CONTRIBUTING.md` §3 and **`docs/CI.md`** (CI correction loop). **Before marking work done, run:**

```bash
pnpm install --frozen-lockfile   # when deps/lockfile changed
pnpm run ci:local                # lint → typecheck → test:coverage → build
```

Optional by change type:

```bash
pnpm run test:e2e                # UI/routing (after playwright install)
pnpm run ci:predeploy            # + Lighthouse (release / bundle budget changes)
```

### Non-obvious gotchas

- **Base path:** Vite `base` is `/DisinfoDesk/` (GitHub Pages). Always include that prefix in URLs and Playwright `baseURL`.
- **First visit:** `ConsentGuard` / onboarding blocks routes until age + privacy checkboxes are accepted; E2E helper `dismissOnboarding()` in `apps/web/e2e/onboarding.ts`.
- **No API keys in env:** Keys go through `apps/web/services/secureApiKeyService.ts` (IndexedDB KeyVault). Do not add `.env` secrets for SPA runtime.
- **Lint:** ESLint `--max-warnings 0` — do not introduce new warnings.
- **i18n:** UI strings live in `apps/web/locales/{de,en}/*.json` — see `docs/I18N_MIGRATION.md`; run parity tests after string changes.
- **AI providers:** six values — `gemini`, `xai`, `anthropic`, `ollama`, `local`, `chrome`; routing via `aiOrchestrationService` / `chatRoutingService`.
- **Long-running dev server:** Use tmux (e.g. session `vite-dev-server`) — `pnpm run dev` binds `0.0.0.0:3000`.
- **Playwright browsers** are not installed by `pnpm install`; run `pnpm exec playwright install chromium` before E2E.
- **CI correction loop:** run `pnpm run ci:local` before done; see `docs/CI.md` and `.cursor/rules/810-ci-correction-loop.mdc`.

### Optional (out of default cloud scope)

- Tauri desktop builds (`src-tauri/`, Rust toolchain)
- Graphify CLI / MCP (`docs/GRAPHIFY_MCP.md`)
- Live AI provider calls (require user keys in Settings)
