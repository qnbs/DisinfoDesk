This guide is the **maintainer- and contributor-facing** counterpart to the user-oriented [`README.md`](README.md).  
**Canonical documentation map:** [`docs/INDEX.md`](docs/INDEX.md).

---

## Table of contents

1. [Ground rules](#1-ground-rules)
2. [Environment & toolchain](#2-environment--toolchain)
3. [Daily workflow](#3-daily-workflow)
4. [TypeScript (`tsconfig.json`)](#4-typescript-tsconfigjson)
5. [Linting & formatting](#5-linting--formatting)
6. [Testing](#6-testing)
7. [Lighthouse CI (`lighthouserc.json`, `budget.json`)](#7-lighthouse-ci-lighthousercjson-budgetjson)
8. [CI/CD expectations](#8-cicd-expectations)
9. [Security & secrets](#9-security--secrets)
10. [AI / Cursor / Graphify (optional)](#10-ai--cursor--graphify-optional)
11. [Pull requests](#11-pull-requests)
12. [Release checklist](#12-release-checklist)
13. [Beiträge (Deutsch)](#13-beiträge-deutsch)

---

## 1. Ground rules

- Follow **[Conventional Commits](https://www.conventionalcommits.org/)** for PR titles and commit messages where possible (`feat:`, `fix:`, `docs:`, `chore:`, …).
- Read **[`instructions.md`](instructions.md)** (execution norm) and relevant sections of **[`PRD.md`](PRD.md)** before larger changes.
- Prefer **small, reviewable PRs** over bulk refactors unless coordinated.
- **Never** commit API keys, tokens, real PII, or screenshots containing secrets (see §9).
- Daten- und Tone-Beiträge für Theorien/Medien folgen [**`apps/web/data/STYLE_GUIDE.md`**](apps/web/data/STYLE_GUIDE.md).

---

## 2. Environment & toolchain

| Requirement | Source of truth |
| --- | --- |
| **Node.js** | `>=22.11.0` — enforced via `package.json` → `devEngines.runtime` |
| **Package manager** | **pnpm 11.x** — `packageManager` field in `package.json` (use Corepack: `corepack enable`) |
| **Install** | `pnpm install --frozen-lockfile` (matches CI) |

Optional but recommended for IDE agents:

- **Graphify** CLI (`graphifyy` on PyPI) + **`mcp`** Python package for Cursor MCP — see **[`docs/GRAPHIFY_MCP.md`](docs/GRAPHIFY_MCP.md)**.

---

## 3. Daily workflow

```bash
pnpm install --frozen-lockfile
pnpm run dev          # Vite dev server — port 3000 (see vite.config.ts)
pnpm run lint
pnpm run typecheck
pnpm run test:ci
pnpm run build
pnpm run preview      # optional: smoke-test production bundle locally
pnpm run test:e2e     # optional: Playwright (requires browsers installed)
```

Before pushing:

```bash
pnpm run ci:local    # lint → typecheck → test:coverage → build (mirrors ci-cd.yml job `ci`)
```

For UI/routing changes, also run **`pnpm run test:e2e`** when feasible.  
Full release gate (incl. Lighthouse): **`pnpm run ci:predeploy`** (alias: `pnpm run predeploy`).

See **[`docs/CI.md`](docs/CI.md)** for the persistent **CI correction loop** (OODA) and workflow map.

---

## 4. TypeScript (`tsconfig.json`)

**App-Config:** [`apps/web/tsconfig.json`](apps/web/tsconfig.json) (`pnpm run typecheck` nutzt `-p apps/web/tsconfig.json`). Root-[`tsconfig.json`](tsconfig.json) kann weiterhin als Einstieg/`extends` existieren.

| Setting | Rationale |
| --- | --- |
| **`strict`: true** | Non-negotiable type safety baseline. |
| **`moduleResolution`: `"bundler"`** | Matches Vite + native ESM. |
| **`jsx`: `"react-jsx"`** | React 19 automatic JSX runtime. |
| **`paths` → `@/*`** | Alias relativ zu `apps/web/` — wie in `apps/web/vite.config.ts` `resolve.alias`. |
| **`skipLibCheck`: true** | Schnellere Builds; Rauschen in Upstream-`.d.ts` toleriert. |

**Excluded from `tsc --noEmit`** (siehe `exclude`):

- `vitest.config.ts`, `vitest.setup.ts`, `__tests__/`, `e2e/` — Test-Runner, nicht App-Graph.

Neue Config-Dateien, die `tsc` irritieren, gezielt unter `exclude` führen — `strict` nicht abschwächen.

---

## 5. Linting & formatting

- **ESLint** is invoked as:

  `eslint "apps/web" --report-unused-disable-directives --max-warnings 0`

  So **warnings fail CI** — fix or suppress with a justified comment.

- **No separate Prettier gate** in CI today; match existing style in touched files.

---

## 6. Testing

| Layer | Command | Notes |
| --- | --- | --- |
| **Unit / integration** | `pnpm run test` / `pnpm run test:ci` | Vitest; deterministische Tests. |
| **Coverage** | `pnpm run test:coverage` | Artefakt unter `apps/web/coverage/`; CI und `ci:local` nutzen dasselbe Script. |
| **E2E** | `pnpm run test:e2e` | Playwright unter `apps/web/e2e/`; Config `apps/web/playwright.config.ts`. |

**Policy:** Do not skip or comment out failing tests to “go green”. Mock network and AI providers in tests.

**i18n:** UI strings live in `apps/web/locales/{de,en}/*.json`. After adding/changing keys, run `pnpm exec vitest run apps/web/__tests__/locales/translationParity.test.ts`. See `docs/I18N_MIGRATION.md`.

---

## 7. Lighthouse CI (`lighthouserc.json`, `budget.json`)

**Purpose:** Performance / a11y / PWA signals in CI (`treosh/lighthouse-ci-action` in `.github/workflows/ci-cd.yml`).

| File | Role |
| --- | --- |
| [`lighthouserc.json`](lighthouserc.json) | **LHCI** config: **`staticDistDir: "./apps/web/dist"`**, Kategorie-Schwellen, optionale Audits, **Resource-Limits in Bytes** für Scripts/Gesamt. |
| [`budget.json`](budget.json) | **Performance budgets** consumed by LHCI (`budgetPath` in CI) — **kilobytes** for `resourceSizes` (e.g. script `1500` ≈ 1.5 MB). |

**Consistency:** Numeric budgets are aligned between files (script ≈ 1.5 MB, total ≈ 3 MB). If you change bundle strategy, update **both** files and run `pnpm run build && pnpm run lighthouse:ci` — Lighthouse is a **blocking** CI gate.

**Note:** CI baut mit Vite aus `apps/web/`; der LHCI-Schritt dient den Artefakten unter `./apps/web/dist`.

---

## 8. CI/CD expectations

**Canonical reference:** [`docs/CI.md`](docs/CI.md) — workflow map, local gate parity, **CI correction loop (OODA)**, agent duties.

Workflows under [`.github/workflows/`](.github/workflows/):

| Workflow | Trigger | Role |
| --- | --- | --- |
| **`ci-cd.yml`** | `push`/`pull_request` to `main` | Lint (**0 warnings**), **typecheck**, **`test:coverage`**, **production build**, **blocking Lighthouse**, Docker push + Pages deploy on `main`; PR docker-smoke |
| **`e2e.yml`** | same | Playwright E2E (Chromium); report under `apps/web/playwright-report/` |
| **`codeql.yml`** | same + weekly Mon 04:00 UTC | Static analysis (`security-extended,security-and-quality`) |
| **`tauri-smoke.yml`** | same | Linux Tauri `cargo check` + `cargo test` |
| **`tauri.yml`** | tags `v*` / manual | Desktop release builds |
| **`graphify-graph.yml`** | **manual** | Optional regeneration of `graphify-out/` artifact |

**Local parity scripts** (root `package.json`):

| Script | Mirrors |
| --- | --- |
| `pnpm run ci:local` | `ci-cd.yml` job `ci` (without Lighthouse upload) |
| `pnpm run ci:predeploy` / `predeploy` | `ci:local` + `lighthouse:ci` |

Shared setup: [`.github/actions/setup-node-pnpm`](.github/actions/setup-node-pnpm/action.yml) — `pnpm install --frozen-lockfile`.

Typecheck and coverage thresholds in **`ci-cd.yml`** are **blocking** (exit code must be 0).

**Correction loop:** Observe → Orient → Decide → Act → Persist. Never weaken gates to go green. See [`instructions.md`](instructions.md) §13 and [`.cursor/rules/810-ci-correction-loop.mdc`](.cursor/rules/810-ci-correction-loop.mdc).

---

## 9. Security & secrets

- **No secrets in git:** use runtime settings + encrypted vault patterns documented in README / [`instructions.md`](instructions.md).
- Validate and sanitize user input before AI calls or persistence (`utils/security.ts`, Zod, etc.).
- Follow [`.cursor/rules/001-core-security.mdc`](.cursor/rules/001-core-security.mdc) when editing sensitive paths.

---

## 10. AI / Cursor / Graphify (optional)

For Cursor, Copilot, or other agents:

- Project rules: [`.cursor/rules/`](.cursor/rules/) — especially **`860-graphify-master.mdc`**.
- **Graphify MCP** setup: [`docs/GRAPHIFY_MCP.md`](docs/GRAPHIFY_MCP.md).
- GitHub Copilot instructions: [`.github/copilot-instructions.md`](.github/copilot-instructions.md).

Refreshing the codebase knowledge graph locally:

```bash
pnpm run graphify:update   # requires `graphify` CLI on PATH
```

---

## 11. Pull requests

1. Branch from `main` with a descriptive name (`feat/…`, `fix/…`, `docs/…`).
2. Keep commits logical; rebase or squash only if it improves clarity.
3. PR description should cover: **problem**, **solution**, **risk**, **test plan**.
4. Link related issues if any.
5. Ensure **green CI** (or explain why not, with maintainer agreement).

---

## 12. Release checklist

For releases, use **[`docs/release_checklist.md`](docs/release_checklist.md)** as the executable gate list.

---

## 13. Beiträge (Deutsch)

Kurzfassung der gleichen Regeln:

- **Leitdokumente:** [`docs/INDEX.md`](docs/INDEX.md) → dort alle zentralen Links; operativ [`instructions.md`](instructions.md), strategisch [`PRD.md`](PRD.md).
- **Toolchain:** Node **≥ 22.11**, **pnpm 11**, Installation mit `pnpm install --frozen-lockfile`.
- **Qualität vor PR:** `pnpm run ci:local`; bei UI-Änderungen möglichst auch `pnpm run test:e2e`; Release: `pnpm run ci:predeploy`.
- **CI-Korrekturschleife:** [`docs/CI.md`](docs/CI.md), [`instructions.md`](instructions.md) §13.
- **TypeScript:** strikt (`strict: true`); Test- und Vitest-Konfigurationsdateien sind aus `tsc` ausgeschlossen — siehe §4.
- **ESLint:** **null Warnungen** (`--max-warnings 0`).
- **Lighthouse:** [`lighthouserc.json`](lighthouserc.json) und [`budget.json`](budget.json) zusammen pflegen (§7).
- **Sicherheit:** keine Secrets im Repo; siehe §9.
- **Optional:** Graphify/MCP — [`docs/GRAPHIFY_MCP.md`](docs/GRAPHIFY_MCP.md).

Fragen und Architektur-Diskussionen: bitte an Maintainer-Issues oder interne Prozesse gemäß [`instructions.md`](instructions.md).

---

*Thank you for helping improve media literacy tooling.*

---

## Anhang — Beiträge zu Datensatz & Naming (von upstream/main)

> **Sensibles Thema:** Inhalte folgen [`apps/web/data/STYLE_GUIDE.md`](apps/web/data/STYLE_GUIDE.md) — neutrale, evidenzbasierte Formulierung.

**Branch-Namen:** `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `data/` — siehe Governance-Templates unter `.github/`.

**Einzeltests:** Vitest — `pnpm exec vitest run apps/web/__tests__/...` · Playwright — `pnpm exec playwright test --config apps/web/playwright.config.ts`.

**Responsible disclosure:** [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
