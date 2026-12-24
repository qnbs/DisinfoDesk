# AGENTS.md

Guidance for AI agents working in this repository. See also `CLAUDE.md` and `CONTRIBUTING.md`.

## Cursor Cloud specific instructions

### Product scope

Single primary runnable product: **DisinfoDesk PWA** (`apps/web/`). No in-repo backend; IndexedDB + optional external AI APIs (user-provided keys in KeyVault). **Tauri** (`src-tauri/`) and **Docker** (`Dockerfile`) are optional and not required for web dev/E2E.

### Services (what to run)

| Service | When | URL |
| --- | --- | --- |
| **Vite dev** | Interactive development | `http://localhost:3000/DisinfoDesk/` — `corepack pnpm run dev` |
| **Vite preview** | Production smoke / Playwright | `http://localhost:4173/DisinfoDesk/` — `corepack pnpm run build` then `corepack pnpm run preview` |
| **Playwright `webServer`** | E2E only | Starts preview automatically when running `corepack pnpm run test:e2e` |

`packages/ui` is bundled by Vite — no separate dev process.

### Toolchain

- **Node** 26.15.1 (`.node-version`, used by CI); `devEngines.runtime` accepts `^22.22.2 || ^24.15.0 || ^26.15.1`
- **pnpm** 12.29.0 is pinned in `package.json`; use `corepack pnpm` to select that exact project version even when a newer global pnpm is installed.
- Install: `corepack pnpm install --frozen-lockfile` from repo root (all scripts live in root `package.json`)
- **Node 25+** no longer bundles Corepack. If `corepack` is missing, install the userland shim into the same user-owned Node prefix with `npm install --global corepack` (see [Corepack installation](https://github.com/nodejs/corepack#installation)); do not use `sudo`. Then use `corepack pnpm` to honor this repository's pin.

### Standard verification commands

See `CONTRIBUTING.md` §3. Typical gate:

```bash
corepack pnpm run lint
corepack pnpm run typecheck
corepack pnpm run test:ci
corepack pnpm run build
```

`ci:local`, `test:e2e`, and `lighthouse:ci` invoke nested `pnpm` commands. Set up the pnpm shim on `PATH` as described in [CONTRIBUTING.md §2](CONTRIBUTING.md#2-environment--toolchain). Then run `pnpm run ci:local` for the combined parity check.

### Resource-aware PR workflow

- Check current CPU and memory pressure before expensive local suites. On constrained hosts, run one resource-intensive command at a time and keep it in the foreground.
- Prefer focused local checks; use hosted GitHub Actions for full E2E, coverage, build, and native-platform matrices when local resources are constrained. Never kill unrelated processes or weaken/skip checks to work around pressure.
- In sandboxed worktrees, verify the `packageManager` pin, lockfile, and installed versions before running local tools; never symlink or reuse a sibling worktree's `node_modules`. Codex may report user-owned Corepack or pnpm caches as read-only because they are outside the workspace roots, regardless of Unix ownership and mode. Use the supported scoped approval mechanism for a frozen install with the existing user caches and store; do not create repeated per-worktree caches. Keep `minimumReleaseAge` and lifecycle-script allowlists enabled. Verify the resulting `node_modules/.modules.yaml` store path and native optional packages before local tests. If registry metadata checks exceed the bounded time or resource budget, stop and rely on hosted CI rather than weakening policy.
- When `cs` is installed, run targeted CodeScene checks before editing production code and after substantive changes; use a bounded, file-scoped delta check before commit/push and review remediation. Report timeouts as incomplete. Local analysis complements, but never replaces, the required remote CodeScene gate.
- For every PR, follow [`CONTRIBUTING.md` §11](CONTRIBUTING.md#11-pull-requests) and use [the PR template](.github/PULL_REQUEST_TEMPLATE.md): wait for applicable workflows and active reviewer runs to finish before another push; never cancel them. Consolidate complete CI and review findings, respect reviewer quotas, verify the head immediately before pushing, and resolve threads only after fixing findings with evidence. Merge only after required contexts pass, then verify post-merge health.

### Task-aware Agent Skills

- Before each substantive work package, discover and activate only relevant existing skills; apply them to implementation and verification while grounding decisions in source and repository policy.
- Search, install, or author a skill only for a genuine recurring capability gap. Inspect provenance, complete instructions, bundled code and dependencies, external access, and tool permissions first; preserve existing skills and avoid duplicates.
- Reuse shared personal skills for general procedures and keep DisinfoDesk-specific skills in `.agents/skills/`. For Claude Code, link each one: `ln -s ../../.agents/skills/<name> .claude/skills/<name>` (checked by `check-docs.mjs`). Use `verify` to try a visible change in a real browser. Skills never override binding repository requirements.

E2E (after `corepack pnpm exec playwright install chromium`): `corepack pnpm run test:e2e`.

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
- **AI providers:** six values — `gemini`, `xai`, `anthropic`, `openrouter`, `ollama`, `chrome`; routing via `aiOrchestrationService` / `chatRoutingService`.
- **Long-running dev server:** Use tmux (e.g. session `vite-dev-server`) — `corepack pnpm run dev` binds `0.0.0.0:3000`.
- **Playwright browsers** are not installed by `corepack pnpm install`; run `corepack pnpm exec playwright install chromium` before E2E.

### Creative identity (owner direction, 2026-12-02)

De-slopping must remove deception, fabricated functionality, unsupported claims, implementation defects and genuinely unnecessary complexity. It must not erase deliberate creative identity, legitimate infotainment, visual richness, atmosphere, humor or showcase value. Preserve and elevate these qualities while maintaining functional honesty, accessibility, performance and scientific integrity.

Decorative, fictional, simulated or illustrative presentation is legitimate when its nature is clear and it does not
misrepresent what the app does. Never restore fabricated evidence, invented live metrics, fictional security
operations, nonfunctional settings or automatic billable AI requests. See #302.

**De-slopping must never again become creative destruction.** The original app (`12830dd` and earlier) is the minimum
for its look and feel, not the ceiling: restore what was flattened and exceed it with one cohesive cyber design
language. In particular:

- Generic minimalism is not a default and "cleaner" is not a success criterion.
- Never rename established features to sound conventional (The Archive, The Vault, Theory Lab, 💀 Generator, …).
- Animation is a product quality. Give reduced motion a calm alternative instead of removing the effect, and show
  motion with recordings, not only screenshots.
- Make colour readable colour by colour (`contrast.test.ts` measures every text colour, #353), never with a blanket override
  that paints everything grey.
- Compare original, current and restored for every route you change: desktop and mobile, German and English
  (`visual-snapshots.yml`).

### Language

**English (`en`) is the canonical primary, default, and fallback language of DisinfoDesk (#225).**

- Wherever only one language is technically possible—including static `apps/web/index.html` (`lang`, `<title>`, SEO/Open Graph/Twitter, `<noscript>`), PWA manifest (`apps/web/config/pwa.ts` name, description, `lang`, shortcuts), `apps/web/metadata.json`, native package metadata (`src-tauri/tauri.conf.json`), startup fallbacks, documentation, code comments, scripts, agent rules, root `README.md`, GitHub issues and PRs, review comments and replies, commit messages, release notes, audit records, and handoffs—always use English (`DisinfoDesk: The Encyclopedia` / `An interactive compendium of modern myths and conspiracy theories`).
- Maintain complete, equally qualified German (`de`) and English (`en`) runtime localization across `apps/web/locales/{de,en}/` and `apps/web/data/`, resolving language in order: explicit persisted user preference (`disinfodesk:language-preference`) → first supported browser/system locale (`de` / `en`) → English (`en`) fallback. Keep `document.documentElement.lang` and `document.title` synchronized before and after React mount without wrong-language flashes.
- The owner's conversational language never changes repository language policy. Communicate with the owner in German while keeping repository artifacts in English. See [`docs/CANONICAL_FACTS.md`](docs/CANONICAL_FACTS.md) for the machine-checked repository facts table.

### Optional (out of default cloud scope)

- Tauri desktop builds (`src-tauri/`, Rust toolchain)
- Graphify CLI / MCP (`docs/GRAPHIFY_MCP.md`)
- Live AI provider calls (require user keys in Settings)
