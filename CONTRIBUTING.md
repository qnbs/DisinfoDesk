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

---

## 1. Ground rules

- Follow **[Conventional Commits](https://www.conventionalcommits.org/)** for PR titles and commit messages where possible (`feat:`, `fix:`, `docs:`, `chore:`, …).
- Read **[`instructions.md`](instructions.md)** (execution norm) and relevant sections of **[`PRD.md`](PRD.md)** before larger changes.
- Prefer **small, reviewable PRs** over bulk refactors unless coordinated.
- **Never** commit API keys, tokens, real PII, or screenshots containing secrets (see §9).
- Contributions to the data and tone of theories and media follow [**`apps/web/data/STYLE_GUIDE.md`**](apps/web/data/STYLE_GUIDE.md).

---

## 2. Environment & toolchain

| Requirement | Source of truth |
| --- | --- |
| **Node.js** | 26.15.1 (`.node-version`, used by CI); `^22.22.2 \|\| ^24.15.0 \|\| ^26.15.1` declared via `package.json` → `devEngines.runtime` |
| **Package manager** | **pnpm 12.29.0** — pinned in `package.json`; use `corepack pnpm` to select the project version |
| **Install** | `corepack pnpm install --frozen-lockfile` (matches CI) |

**Node.js 25 and newer:** Corepack is no longer bundled with Node.js. If the `corepack` command is missing, install the userland shim into the same user-owned Node prefix with `npm install --global corepack` ([official installation instructions](https://github.com/nodejs/corepack#installation)); do not use `sudo`. Then `corepack pnpm` selects the exact version pinned by this repository.

Run `corepack enable pnpm` to make the pinned launcher available to scripts that invoke nested `pnpm`, including `ci:local`, `test:e2e`, and `lighthouse:ci`. If the Node.js prefix is system-owned, use `corepack enable pnpm --install-directory <writable-bin>` with an existing user-owned directory on `PATH`, such as `~/.local/bin` on Linux.

Optional but recommended for IDE agents:

- **Graphify** CLI (`graphifyy` on PyPI) + **`mcp`** Python package for Cursor MCP — see **[`docs/GRAPHIFY_MCP.md`](docs/GRAPHIFY_MCP.md)**.

---

## 3. Daily workflow

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm run dev          # http://localhost:3000/DisinfoDesk/, runs until you stop it with Ctrl+C
```

Run the checks in a second terminal, or after you stop the dev server:

```bash
corepack pnpm run lint
corepack pnpm run typecheck
corepack pnpm run test:ci
corepack pnpm run build
```

To inspect the production bundle after the build, run `corepack pnpm run preview`. It serves
`http://localhost:4173/DisinfoDesk/` and also runs until you stop it.

Before pushing:

```bash
corepack enable                # once for the active Node.js prefix; ci:local invokes nested pnpm commands
pnpm run ci:local              # lint, typecheck, test:coverage, build, check:bundle, build:root, check:offline
```

For UI-heavy changes, run **`corepack pnpm run test:e2e`** locally when feasible. Build the production bundle first and
install the browser with `corepack pnpm exec playwright install chromium`. The test runner starts the preview when needed.

---

## 4. TypeScript (`tsconfig.json`)

**App configuration:** [`apps/web/tsconfig.json`](apps/web/tsconfig.json) (`corepack pnpm run typecheck` uses `-p apps/web/tsconfig.json`). The root [`tsconfig.json`](tsconfig.json) can remain as an entry point or for `extends`.

**Compiler package split:** `typescript7` aliases stable `typescript@7.0.2`; its native `tsc` binary is
used by the existing typecheck scripts. `typescript` aliases `@typescript/typescript6@6.0.2` to provide
the Compiler API required by `typescript-eslint` (`tsc6` is available for explicit parity checks).
Keep TypeScript 7 under the `typescript7` alias: the current `typescript-eslint` release declares its
optional `@typescript/native` peer only for TypeScript 7.1+, so exposing 7.0.2 under that peer name is
incompatible. Editor language services remain editor-managed; this change adds no `typescript.tsdk`
setting. VS Code users can opt into native TypeScript through the
[official TypeScript 7 extension](https://marketplace.visualstudio.com/items?itemName=TypeScriptTeam.native-preview);
other editors are not qualified by this CLI migration. Revisit after TypeScript 7.1 is stable and supported.

| Setting | Rationale |
| --- | --- |
| **`strict`: true** | Non-negotiable type safety baseline. |
| **`moduleResolution`: `"bundler"`** | Matches Vite + native ESM. |
| **`jsx`: `"react-jsx"`** | React 19 automatic JSX runtime. |
| **`paths` → `@/*`** | Alias relative to `apps/web/`, like `resolve.alias` in `apps/web/vite.config.ts`. |
| **`skipLibCheck`: true** | Faster builds; noise in upstream `.d.ts` files is tolerated. |

**Excluded from `tsc --noEmit`** (see `exclude`):

- `vitest.config.ts`, `vitest.setup.ts`, `__tests__/`, `e2e/`: test runners, not part of the app graph.

List new configuration files that confuse `tsc` under `exclude` on purpose; never weaken `strict`.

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
| **Unit / integration** | `corepack pnpm run test` / `corepack pnpm run test:ci` | Deterministic Vitest tests. |
| **Coverage** | `corepack pnpm run test:coverage` | Artifact in `apps/web/coverage/`; CI uses the same command and sends the LCOV report and the JUnit results to [Codecov](https://app.codecov.io/gh/qnbs/DisinfoDesk) (`codecov.yml`). Codecov only informs: its statuses never block, and the thresholds in `apps/web/vitest.config.ts` stay the gate. |
| **E2E** | `corepack pnpm run test:e2e` | Playwright in `apps/web/e2e/`; configuration `apps/web/playwright.config.ts`. |

**Policy:** Do not skip or comment out failing tests to “go green”. Mock network and AI providers in tests.

**i18n:** UI strings live in `apps/web/locales/{de,en}/*.json`. After changing strings, run
`corepack pnpm exec vitest run --config ./apps/web/vitest.config.ts apps/web/__tests__/locales/translationParity.test.ts`.
See [the i18n guide](docs/I18N_MIGRATION.md).

---

## 7. Lighthouse CI (`lighthouserc.json`, `budget.json`)

**Purpose:** The blocking CI gate runs the lockfile-pinned `@lhci/cli` 0.16.1 (Lighthouse 13.6.0) through the workspace `pnpm run lighthouse:ci` command.

| File | Role |
| --- | --- |
| [`lighthouserc.json`](lighthouserc.json) | **LHCI** config: **`staticDistDir: "./apps/web/.lighthouse"`** with the URL `/DisinfoDesk/`, category thresholds, optional audits, **resource limits in bytes** for scripts and in total. |
| [`budget.json`](budget.json) | **Blocking resource budgets** passed to the independent `lhci assert --no-lighthouserc --budgetsFile=./budget.json` command by [`scripts/ci/lighthouse-ci.mjs`](scripts/ci/lighthouse-ci.mjs) — **kilobytes** for `resourceSizes` (e.g. script `1500` ≈ 1.5 MB). |

**Consistency:** Numeric budgets are aligned between files (script ≈ 1.5 MB, total ≈ 3 MB). If you change bundle strategy, update **both** files and run `corepack pnpm run build && corepack pnpm run lighthouse:ci`. Lighthouse execution, report availability, non-performance assertions, and resource budgets remain blocking CI gates.

**Temporary Lighthouse 13 exception (PR #476):** With owner authorization, `categories:performance` retains the original `minScore: 0.85` but uses LHCI's `warn` level during the security-driven CLI migration. LHCI still prints and saves a failing performance assertion, but a warning alone does not produce a non-zero exit code. This is not another threshold reduction: every other configured assertion and the independent resource-budget check remain blocking. The following hosted cycles show substantial first-run and cycle-to-cycle variation:

| Hosted run / head | Performance scores (three runs) | LCP (ms) | TBT (ms) |
| --- | --- | --- | --- |
| [47505360526](https://github.com/qnbs/DisinfoDesk/actions/runs/47505360526) / `38c186d8` | 0.57 / 0.78 / 0.78 | 4,992 / 4,301 / 4,313 | 1,033.5 / 128.5 / 131 |
| [47507007039](https://github.com/qnbs/DisinfoDesk/actions/runs/47507007039) / `739908b2` | 0.53 / 0.79 / 0.79 | 5,288 / 4,391 / 4,437 | 1,636.5 / 291 / 274.5 |
| [47509820404](https://github.com/qnbs/DisinfoDesk/actions/runs/47509820404) / `cbb9f77` | 0.59 / 0.84 / 0.84 | 4,988 / 4,300 / 4,304 | 1,063 / 115 / 121 |
| [47512100520](https://github.com/qnbs/DisinfoDesk/actions/runs/47512100520) / `c3023c1` | 0.57 / 0.82 / 0.82 | 5,055 / 4,355 / 4,365 | 1,154.5 / 179.5 / 183.5 |
| [47516964679](https://github.com/qnbs/DisinfoDesk/actions/runs/47516964679) / `b7a85b7` | 0.55 / 0.79 / 0.78 | 5,169 / 4,427 / 4,428 | 1,309 / 265.5 / 291 |

Keep follow-up [#226](https://github.com/qnbs/DisinfoDesk/issues/226) open. Prioritize reproducing the first-run variance under equivalent hosted conditions, then use the reports to improve initial LCP and main-thread work without removing or further accelerating creative application elements. Restore `categories:performance` to `error` at 0.85 only after two consecutive exact-head hosted Lighthouse 13 cycles each produce three performance scores of at least 0.85, while TBT stays within 700 ms, resource budgets pass, and all other required gates remain green.

**Note:** CI builds with Vite from `apps/web/`. The LHCI step serves a copy of `./apps/web/dist` under `DisinfoDesk/`, so that the base path of GitHub Pages matches.

---

## 8. CI/CD expectations

Workflows under [`.github/workflows/`](.github/workflows/):

| Workflow | Trigger | Role |
| --- | --- | --- |
| **`ci-cd.yml`** | `push`/`pull_request` to `main` | Lint (**0 warnings**), **typecheck**, unit tests + coverage, **production build**, bundle/offline checks, Lighthouse, PR `docker-smoke`; on `main`, runs `e2e.yml` and `tauri-smoke.yml` in parallel with `ci` and gates Docker push + Pages deploy on all three passing. |
| **`e2e.yml`** | `pull_request` to `main` + `workflow_call` | Playwright E2E, divided among three machines; the check `e2e` passes only if all parts pass. Uploads `apps/web/playwright-report/` and (on failure) `apps/web/test-results/`. |
| **`tauri-smoke.yml`** | `pull_request` to `main` + `workflow_call` + manual | Linux Tauri build, Rust tests, and desktop WebDriver smoke check. |
| **CodeQL default setup** | same + weekly | Static analysis for Actions, JS/TS and Rust (extended suite). Configured in repository settings; there is no workflow file. |
| **`tauri.yml`** | tags `v*` / manual | Desktop builds. |
| **`pages-retention.yml`** | after each Pages deployment / manual (dry run by default) | Keeps the newest three `github-pages` deployment records. |
| **`snyk.yml`** | weekly / manual, `main` only | Snyk scan of the npm packages; a signal, not a merge gate. Skipped without `SNYK_TOKEN`; Rust is not covered. |
| **`dependency-audit.yml`** | `pull_request` to `main` + daily schedule + manual | Runs `pnpm audit --audit-level=high` on `pnpm-lock.yaml` and `cargo audit` on `src-tauri/Cargo.lock`. |
| **`graphify-graph.yml`** | **manual** | Optional regeneration of `graphify-out/` artifact — see Graphify docs. |

Cached CI jobs share [`.github/actions/setup-node-pnpm`](.github/actions/setup-node-pnpm/action.yml). Typecheck and coverage thresholds in **`ci-cd.yml`** are **blocking** (exit code must be 0); on `main`, neither GitHub Pages nor GHCR publishes unless `ci`, E2E, and Tauri Smoke all succeed. Use `corepack pnpm run ci:local` to run the local parity gate before pushing.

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
corepack pnpm run graphify:update   # requires `graphify` CLI on PATH
```

---

## 11. Pull requests

1. Branch from a clean, current `main` with a descriptive name (`feat/…`, `fix/…`, `docs/…`). Keep the PR to one independently reviewable change; do not push directly to `main`.
2. Use precise Conventional Commit messages with a meaningful subsystem scope and imperative summary (`type(scope): …`) where supported by the change. Keep commits atomic; for nontrivial changes, explain the motivation, implementation rationale, constraints, and meaningful verification in the commit body. Sign commits with the existing authorized Git signing configuration.
3. Give the PR a specific title that names its engineering domain and principal outcome; include issue references where established convention supports them. Describe the observable result, scope and non-goals, risk and rollback, relevant issue links, verification commands/results, and remaining limitations. Distinguish completed and partial acceptance from pending work.
4. Run focused local checks serially. On a constrained host, check available resources before expensive suites, do not background or overlap CPU/memory-heavy commands, and use hosted CI for full coverage, E2E, build, and native-platform matrices. When `cs` is installed, run targeted CodeScene analysis before production-code changes and after substantive edits, then a bounded staged or branch delta check before commit/push and after review fixes. Record actual results; a timeout or incomplete run is not a pass. Local CodeScene complements the required remote gate. Never kill unrelated work or skip/weaken a gate to work around local pressure.
5. For UI or visual changes, attach evidence from the running application. Cover each changed route on desktop and mobile in DE and EN; for creative restoration, compare the historical original, current state, and proposal. Include a short recording for motion and show the reduced-motion behavior. Mockups alone do not qualify.
6. Keep public PR text and artifacts free of credentials, personal names/emails, private research or user data, and local filesystem paths. Use synthetic profiles and fixtures for screenshots and test evidence.
7. After each push, do not push another correction while any applicable workflow for that head is queued, pending, or running; wait for all CI/CD, E2E, visual, Tauri, security, and other relevant workflows to finish, and never cancel them to accelerate a cycle. Wait for active reviewer runs too. Use `gh run watch` or spaced status checks rather than aggressive polling. Distinguish unavailable, exhausted, and rate-limited reviewers; do not wait indefinitely, retrigger them unnecessarily, or enable paid overage without explicit owner approval.
8. Once the cycle is terminal, collect all failures, complete review bodies, inline threads, top-level comments, annotations, and outside-diff findings and nitpicks. Fetch all pages of GraphQL `reviewThreads` and inspect comments, resolution, and outdated status. Validate and deduplicate findings, then make one coherent correction batch with focused local checks. Recheck the remote head and active workflow state immediately before a single push. Reply in applicable original threads with the resolving commit and concrete evidence using `addPullRequestReviewThreadReply` or the supported inline reply endpoint; resolve threads only after the defect is fixed or the finding is demonstrably stale, duplicate, superseded, or incorrect with evidence, then re-query to confirm resolution. Explicitly disposition threadless findings in the relevant discussion. An outdated thread or a successful reply alone does not establish resolution.
9. Before merge, inspect the current repository ruleset and verify mergeability, resolved conversations, and every required status context on the exact current head SHA. Record the SHA and check-run links in the PR. A green check from an earlier head is stale; repeat the full qualification cycle after every push. Never bypass a required check or protection rule. After merge, verify main’s health and applicable security results before starting the next work package.
10. Add notable changes to [`CHANGELOG.md`](CHANGELOG.md) under `[Unreleased]`, or state "No changelog entry" and why in the PR description.

---

## 12. Release checklist

For releases, use **[`docs/release_checklist.md`](docs/release_checklist.md)** as the executable gate list.

---

*Thank you for helping improve media literacy tooling.*

---

## Appendix: contributions to the dataset, and naming

> **Sensitive subject:** content follows [`apps/web/data/STYLE_GUIDE.md`](apps/web/data/STYLE_GUIDE.md): neutral, evidence-based wording.

**Branch names:** `feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `data/`; see the governance templates in `.github/`.

**Single tests:** Vitest: `corepack pnpm exec vitest run --config ./apps/web/vitest.config.ts apps/web/__tests__/...`; Playwright: `corepack pnpm exec playwright test --config apps/web/playwright.config.ts`.

**Responsible disclosure:** [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
