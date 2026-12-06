---
name: disinfodesk-pr-qualification
description: Run exact-head local verification, Playwright preview E2E, contrast/offline/docs gates, review-thread resolution, and post-merge main checks for DisinfoDesk pull requests. Use when verifying, pushing, reviewing, or merging changes in DisinfoDesk. Do not use for purely exploratory research or non-DisinfoDesk repositories.
---

# DisinfoDesk PR Qualification & Merge Convergence

Use this skill when qualifying a DisinfoDesk change locally, converging hosted CI/review findings, merging a pull request, or checking post-merge `main` health. Authoritative policies live in `AGENTS.md`, `CONTRIBUTING.md` (§3, §11), `.github/PULL_REQUEST_TEMPLATE.md`, and `docs/CANONICAL_FACTS.md` — defer to those files if anything diverges.

## 1. Toolchain & Environment

- Always invoke `corepack pnpm` so the repository's `packageManager` pin in `package.json` is enforced.
- Never symlink or reuse a sibling worktree's `node_modules`.
- If nested `pnpm` calls fail with `ERR_PNPM_BAD_PM_VERSION`, put a `corepack`-backed `pnpm` shim on `PATH` as described in `CONTRIBUTING.md` §2.

## 2. Standard Local Gate (Before Pushing)

Run focused checks first, then the exact verification gate for your scope:

```bash
corepack pnpm run lint          # ESLint --max-warnings 0
corepack pnpm run typecheck     # app TypeScript strict check
corepack pnpm run typecheck:tests
corepack pnpm exec vitest run <targeted-test-files>
corepack pnpm run build
node scripts/ci/check-bundle.mjs
node scripts/ci/check-offline.mjs apps/web/dist
node scripts/ci/check-docs.mjs
git diff --check
```

### Repository-Specific Gotchas

- **`check-offline.mjs`** requires the explicit `apps/web/dist` argument.
- **`contrast.test.ts`** scans all `.tsx` files in `apps/web/components/` and `apps/web/contexts/` for `text-*` classes and enforces WCAG 2.2 AA (`>= 4.5:1`) against `slate-900`, plus specific dark/light surface contracts (for example `OmniSearch.tsx` selected subtitle and `appearance-dark-island`). Run `apps/web/__tests__/components/contrast.test.ts` after any UI edit.
- **`translationParity.test.ts`** verifies DE/EN key parity across all locale namespaces (`apps/web/locales/{de,en}/*.json`). Run it after any string edit.
- **`docsDrift.test.ts`** and `scripts/ci/check-docs.mjs` enforce parity across `docs/CANONICAL_FACTS.md`, `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `budget.json`, `lighthouserc.json`, and `.github/PULL_REQUEST_TEMPLATE.md`.

### Local Playwright E2E & Accessibility Against Production Preview

Avoid Playwright's `webServer` cwd mismatch by serving the built preview externally with the `/DisinfoDesk/` base path:

```bash
./node_modules/.bin/vite preview --config apps/web/vite.config.ts --port 4173 --strictPort --host 127.0.0.1 &
BASE_URL="http://127.0.0.1:4173/DisinfoDesk/" corepack pnpm exec playwright test <spec>
```

First-visit onboarding/consent blocks routes until accepted; reuse `dismissOnboarding()` from `apps/web/e2e/onboarding.ts`.

## 3. Sequential PR, Review & Merge Protocol

1. **Wait before pushing again:** never push a follow-up commit while applicable exact-head workflows or active reviewer runs are still in progress, and never cancel running workflows.
2. **Consolidate all review surfaces:** fetch PR checks, top-level comments, and GraphQL `reviewThreads` (including outdated unresolved threads — outdated does not mean resolved).
3. **CodeQL & static analysis:** avoid dynamic `new RegExp(...)` built from locale/user strings in tests or app code (use plain substring assertions or exact string matching); keep cyclomatic complexity bounded for CodeScene (`<= 10` per function).
4. **Resolve with evidence:** reply to each resolved thread with the fixing commit SHA and concrete verification evidence, then resolve the thread.
5. **Exact-head gate before merge:** verify `mergeStateStatus: CLEAN`, `0` unresolved review threads, and all required checks (`CI (Lint, Test, Build, Lighthouse)`, `e2e`, `Tauri Rust Smoke (Linux)`, `Docker Build (smoke)`) passing on the exact head commit SHA.
6. **Honest issue disposition:** keep issues open whenever acceptance criteria remain partial; never auto-close an issue from a partial increment. Never bump versions or create release tags without explicit owner authorization.
7. **Post-merge verification:** after squash-merging with `--match-head-commit <SHA>`, update local `main` and verify that the resulting `main` `CI/CD Pipeline` (including `Deploy to GitHub Pages` and `Docker Build & Push`) and `CodeQL` runs complete cleanly before opening the next PR.
