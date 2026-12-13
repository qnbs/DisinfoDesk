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

Run focused checks with fail-fast execution (`set -euo pipefail`) so no earlier failure is masked:

```bash
set -euo pipefail
corepack pnpm run lint          # ESLint --max-warnings 0
corepack pnpm run typecheck     # app TypeScript strict check
corepack pnpm run typecheck:tests
corepack pnpm exec vitest run --config ./apps/web/vitest.config.ts <targeted-test-files>
corepack pnpm run build
node scripts/ci/check-bundle.mjs
node scripts/ci/check-offline.mjs apps/web/dist
node scripts/ci/check-docs.mjs
git diff --check
```

Before pushing, run `corepack pnpm run ci:local` (which also covers full coverage thresholds, the root build, and the root offline check). On resource-constrained hosts, `CONTRIBUTING.md` allows running focused checks locally and relying on hosted CI for full coverage and matrices rather than weakening checks.

### Local CodeScene Shift-Left Preflight (`#238`, `#244`)

Run the local CodeScene CLI (`cs`) proactively before committing and before every push — never wait for remote CodeScene failures:

- **Before editing:** establish baselines with `node scripts/ci/check-codescene.mjs --mode files <paths...>` (or `CS_DISABLE_VERSION_CHECK=1 cs review <file> --output-format json`).
- **Pre-commit check:** run `corepack pnpm run check:codescene --mode staged` (invokes `cs delta --staged --error-on-warnings`).
- **Pre-push check (including review fixes and rebases):** run `corepack pnpm run check:codescene --mode pr --base origin/main` (resolves actual full `merge-base` via `git merge-base`).
- **Rules:** always set `CS_DISABLE_VERSION_CHECK=1`, never pass `--verbose`, never suppress or game Code Health via artificial fragmentation, and fail closed on malformed or incomplete CLI output. Distinguish `clean` / `empty-scope` (exit `0`), `degraded` / `malformed` / `incomplete` (exit `1`, never masked by `--allow-unavailable`), `unavailable` (exit `2`), and `unauthenticated` (exit `3`). Verify CLI version (`cs version`) and auth (`cs auth status --output-format json`) without exposing credentials. A green local run complements — never replaces — hosted exact-head CodeScene qualification.

### Repository-Specific Gotchas

- **`check-offline.mjs`** requires the explicit `apps/web/dist` argument.
- **`contrast.test.ts`** statically checks `text-<color>-<shade>` utilities in `apps/web/components/` and `apps/web/contexts/` against `slate-900` plus explicit light-theme contracts. Run `corepack pnpm exec vitest run --config ./apps/web/vitest.config.ts apps/web/__tests__/components/contrast.test.ts` after UI edits, and pair with browser `axe-core` checks for colours not covered by the static regex.
- **`translationParity.test.ts`** verifies DE/EN key parity across locale JSON namespaces (`apps/web/locales/{de,en}/*.json`). Run it after any locale edit.
- **`docsDrift.test.ts`** and `scripts/ci/check-docs.mjs` enforce parity across `docs/CANONICAL_FACTS.md`, `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `budget.json`, `lighthouserc.json`, and `.github/PULL_REQUEST_TEMPLATE.md`.

### Local Playwright E2E & Accessibility Against Production Preview

Start a dedicated preview process on a verified port, wait for it to listen, always stop it on exit, and pass both `--config apps/web/playwright.config.ts` and `E2E_BASE_URL` (so Playwright skips its internal `webServer` and uses the exact preview you started):

```bash
set -euo pipefail
PORT=4173
./node_modules/.bin/vite preview --config apps/web/vite.config.ts --port "$PORT" --strictPort --host 127.0.0.1 >/tmp/dd-preview.log 2>&1 &
SRV_PID=$!
trap 'kill "$SRV_PID" 2>/dev/null || true' EXIT
for _ in $(seq 1 20); do
  kill -0 "$SRV_PID" 2>/dev/null || { cat /tmp/dd-preview.log; exit 1; }
  curl -sf "http://127.0.0.1:${PORT}/DisinfoDesk/" >/dev/null 2>&1 && break
  sleep 0.5
done
kill -0 "$SRV_PID" 2>/dev/null && curl -sf "http://127.0.0.1:${PORT}/DisinfoDesk/" >/dev/null
E2E_BASE_URL="http://127.0.0.1:${PORT}/DisinfoDesk/" corepack pnpm exec playwright test --config apps/web/playwright.config.ts <spec>
```

First-visit onboarding/consent blocks routes until accepted; reuse `dismissOnboarding()` from `apps/web/e2e/onboarding.ts`.

## 3. Sequential PR, Review & Merge Protocol

1. **Wait before pushing again:** never push a follow-up commit while applicable exact-head workflows or active reviewer runs are still in progress, and never cancel running workflows.
2. **Consolidate all review surfaces:** fetch PR checks, top-level comments, and GraphQL `reviewThreads` (including outdated unresolved threads — outdated does not mean resolved).
3. **CodeQL & static analysis:** avoid dynamic `new RegExp(...)` built from locale/user strings in tests or app code (use plain substring assertions or exact string matching); keep cyclomatic complexity bounded for CodeScene (`<= 10` per function).
4. **Resolve with evidence:** reply to each resolved thread with the fixing commit SHA and concrete verification evidence, then resolve the thread.
5. **Exact-head gate before merge:** verify `mergeStateStatus: CLEAN`, `0` unresolved review threads, and all required checks (`CI (Lint, Test, Build, Lighthouse)`, `e2e`, `Tauri Rust Smoke (Linux)`, `Docker Build (smoke)`) passing on the exact head commit SHA.
6. **Honest issue disposition:** keep issues open whenever acceptance criteria remain partial; never auto-close an issue from a partial increment. Never bump versions or create release tags without explicit owner authorization.
7. **Post-merge verification:** after squash-merging with `--match-head-commit <SHA>` (never pass `--delete-branch` when running inside a git worktree; delete the remote branch separately after switching away), update local `main` and verify that the resulting `main` `CI/CD Pipeline` (including `Deploy to GitHub Pages` and `Docker Build & Push`) and `CodeQL` runs complete cleanly before opening the next PR.
