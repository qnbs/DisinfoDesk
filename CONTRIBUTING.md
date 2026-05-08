# Contributing to DisinfoDesk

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
pnpm run lint && pnpm run typecheck && pnpm run test:ci
```

For UI-heavy changes, run **`pnpm run test:e2e`** locally when feasible.

---

## 4. TypeScript (`tsconfig.json`)

**Location:** root [`tsconfig.json`](tsconfig.json) (single config; no `src/` folder — app lives at repo root).

| Setting | Rationale |
| --- | --- |
| **`strict`: true** | Non-negotiable type safety baseline. |
| **`moduleResolution`: `"bundler"`** | Matches Vite + native ESM. |
| **`jsx`: `"react-jsx"`** | React 19 automatic JSX runtime. |
| **`paths` → `@/*`** | Alias to repo root — consistent with Vite `resolve.alias`. |
| **`allowImportingTsExtensions`: true** | Used with `noEmit` + bundler workflow. |
| **`skipLibCheck`: true** | Faster builds; upstream `.d.ts` noise tolerated. |

**Excluded from `tsc --noEmit`** (see `exclude` array):

- `vitest.config.ts`, `vitest.setup.ts` — configured for Vitest, not the app compile graph.
- `__tests__/`, `e2e/` — tested by Vitest / Playwright runners; exclusion avoids pulling test-only globals into the app typecheck.

If you add new **root-level** config files that confuse `tsc`, extend `exclude` deliberately rather than weakening `strict`.

---

## 5. Linting & formatting

- **ESLint** is invoked as:

  `eslint . --ext .ts,.tsx --report-unused-disable-directives --max-warnings 0`

  So **warnings fail CI** — fix or suppress with a justified comment.

- **No separate Prettier gate** in CI today; match existing style in touched files.

---

## 6. Testing

| Layer | Command | Notes |
| --- | --- | --- |
| **Unit / integration** | `pnpm run test` / `pnpm run test:ci` | Vitest; deterministic tests only. |
| **Coverage** | `pnpm run test:coverage` | Optional locally; CI uploads coverage from `test:ci -- --coverage`. |
| **E2E** | `pnpm run test:e2e` | Playwright under `e2e/`; install browsers via `pnpm exec playwright install chromium` (see CI). |

**Policy:** Do not skip or comment out failing tests to “go green”. Mock network and AI providers in tests.

---

## 7. Lighthouse CI (`lighthouserc.json`, `budget.json`)

**Purpose:** Performance / a11y / PWA signals in CI (`treosh/lighthouse-ci-action` in `.github/workflows/ci-cd.yml`).

| File | Role |
| --- | --- |
| [`lighthouserc.json`](lighthouserc.json) | **LHCI** config: collects against `./dist`, category thresholds, optional audits, **resource size ceilings in bytes** for scripts/total. |
| [`budget.json`](budget.json) | **Performance budgets** consumed by LHCI (`budgetPath` in CI) — **kilobytes** for `resourceSizes` (e.g. script `1500` ≈ 1.5 MB). |

**Consistency:** Numeric budgets are aligned between files (script ≈ 1.5 MB, total ≈ 3 MB). If you change bundle strategy, update **both** files and verify Lighthouse still passes (job may `continue-on-error: true` — still treat regressions seriously).

**Note:** LHCI uses `staticDistDir: "./dist"` and URL `http://localhost/` — the action serves the built folder; no manual server step is required in CI.

---

## 8. CI/CD expectations

Workflows under [`.github/workflows/`](.github/workflows/):

| Workflow | Trigger | Role |
| --- | --- | --- |
| **`ci-cd.yml`** | `push`/`pull_request` to `main` | Lint (**0 warnings**), **typecheck**, unit tests + coverage, **production build**, Lighthouse, Docker push + Pages deploy on `main`. |
| **`e2e.yml`** | same | Playwright E2E. |
| **`codeql.yml`** | same + weekly | Static analysis. |
| **`tauri.yml`** | tags `v*` / manual | Desktop builds. |
| **`graphify-graph.yml`** | **manual** | Optional regeneration of `graphify-out/` artifact — see Graphify docs. |

Typecheck in **`ci-cd.yml`** is **blocking** (exit code must be 0).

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
- **Qualität vor PR:** `pnpm run lint && pnpm run typecheck && pnpm run test:ci`; bei UI-Änderungen möglichst auch `pnpm run test:e2e`.
- **TypeScript:** strikt (`strict: true`); Test- und Vitest-Konfigurationsdateien sind aus `tsc` ausgeschlossen — siehe §4.
- **ESLint:** **null Warnungen** (`--max-warnings 0`).
- **Lighthouse:** [`lighthouserc.json`](lighthouserc.json) und [`budget.json`](budget.json) zusammen pflegen (§7).
- **Sicherheit:** keine Secrets im Repo; siehe §9.
- **Optional:** Graphify/MCP — [`docs/GRAPHIFY_MCP.md`](docs/GRAPHIFY_MCP.md).

Fragen und Architektur-Diskussionen: bitte an Maintainer-Issues oder interne Prozesse gemäß [`instructions.md`](instructions.md).

---

*Thank you for helping improve media literacy tooling.*
