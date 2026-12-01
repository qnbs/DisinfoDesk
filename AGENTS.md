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

- **Node** ≥ 22.12 (`package.json` → `devEngines.runtime`)
- **pnpm** 11.x via Corepack: `corepack enable` (once per VM if needed)
- Install: `pnpm install --frozen-lockfile` from repo root (all scripts live in root `package.json`)

### Standard verification commands

See `CONTRIBUTING.md` §3. Typical gate:

```bash
pnpm run lint
pnpm run typecheck
pnpm run test:ci
pnpm run build
```

E2E (after `pnpm exec playwright install chromium`): `pnpm run test:e2e`.

### Changelog

`CHANGELOG.md` is the single source for release notes ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/)).

- A pull request with a notable change adds an entry under `[Unreleased]` with its number. Otherwise it states
  "No changelog entry" and the reason in its description.
- Write what changes for users. Never add dates, versions or verification claims without evidence.
- A version gets a section only when its tag is about to be created; `docs/releases/<version>.md` is derived from it.

### Non-obvious gotchas

- **Base path:** Vite `base` is `/DisinfoDesk/` (GitHub Pages). Always include that prefix in URLs and Playwright `baseURL`.
- **First visit:** `ConsentGuard` / onboarding blocks routes until age + privacy checkboxes are accepted; E2E helper `dismissOnboarding()` in `apps/web/e2e/onboarding.ts`.
- **No API keys in env:** Keys go through `apps/web/services/secureApiKeyService.ts` (IndexedDB KeyVault). Do not add `.env` secrets for SPA runtime.
- **Lint:** ESLint `--max-warnings 0` — do not introduce new warnings.
- **i18n:** UI strings live in `apps/web/locales/{de,en}/*.json` — see `docs/I18N_MIGRATION.md`; run parity tests after string changes.
- **AI providers:** six values — `gemini`, `xai`, `anthropic`, `ollama`, `local`, `chrome`; routing via `aiOrchestrationService` / `chatRoutingService`.
- **Long-running dev server:** Use tmux (e.g. session `vite-dev-server`) — `pnpm run dev` binds `0.0.0.0:3000`.
- **Playwright browsers** are not installed by `pnpm install`; run `pnpm exec playwright install chromium` before E2E.

### Optional (out of default cloud scope)

- Tauri desktop builds (`src-tauri/`, Rust toolchain)
- Graphify CLI / MCP (`docs/GRAPHIFY_MCP.md`)
- Live AI provider calls (require user keys in Settings)
