# Migration: npm → pnpm v11 — DisinfoDesk

> **Historical plan (2026-05-05).** The migration has been carried out; the repository uses pnpm 11. Translated from
> German on 2026-12-02; the content is unchanged. **Do not carry out these steps again**: they would undo a finished
> migration.
>
> **Status at the time**: WAITING FOR APPROVAL — confirm with `PLAN APPROVED`, then phase 4 starts.
> **Repository profile**: single package (no monorepo), React 19 + Vite 6 + Vitest 2 + Playwright 1.58 + Tauri.
> **Created**: 2026-05-05 — Cursor Composer 2 plan mode.
> **See also:** [docs/GRAPHIFY_MCP.md](../../docs/GRAPHIFY_MCP.md) (agent and IDE tooling, independent of pnpm).

---

## 0. Agreed settings (from phase 2)

| Setting | Value | Reason |
| --- | --- | --- |
| `minimumReleaseAge` | `4320` (72 h) | Stricter supply-chain protection for a disinformation research PWA with AI provider SDKs. |
| Peer strategy | `peerDependencyRules` with `allowedVersions` and a targeted `ignoreMissing` | Consistent with KISS and DRY; avoids `shamefully-hoist`. |
| Node runtime | `devEngines.runtime` (`>=22.11.0`, `onFail: 'error'`) | Fails fast, deterministic, compatible with Corepack. |
| Package manager | `pnpm@11.x` (latest stable) through Corepack | Enabled with `corepack enable` in CI and Docker. |

---

## 1. Pre-flight: security and operations checklist (manual, before phase 4)

- [ ] **Agent review tab closed** (prevents race conditions in multi-file writes).
- [ ] **Format on save disabled** (Prettier and ESLint paused until the migration is complete).
- [ ] **Defensive commit on `main`** before phase 4 starts: `git add -A && git commit -m "pre-pnpm-migration baseline"`.
- [ ] **Create a branch**: `git switch -c chore/pnpm-v11-migration`.
- [ ] **Node 22.11+ active**: `node --version` → ≥ v22.11.0.
- [ ] **Corepack active**: `corepack enable` locally.

---

## 2. Existing npm surface (inventory)

| File | Relevant place | Action |
| --- | --- | --- |
| [`package.json`](../../package.json) | lines 17–31, scripts (`predeploy`, `test:e2e`); no `engines` or `packageManager` | Steps 1, 4 |
| [`package-lock.json`](../../package-lock.json) | 470 KB, npm v3 lockfile | Step 1 (import and delete) |
| [`Dockerfile`](../../Dockerfile) | lines 7–18 `node:22-alpine` + `npm ci --ignore-scripts` + `npm run build` | Step 5 |
| [`.dockerignore`](../../.dockerignore) | No excludes for the pnpm store | Step 5 |
| [`docker-compose.yml`](../../docker-compose.yml) | No direct npm calls | Unchanged |
| [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml) | `cache: 'npm'` + `npm ci` + `npm run *` | Step 5 |
| [`.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml) | `cache: 'npm'` + `npm ci` + `npx playwright` | Step 5 |
| [`.github/workflows/tauri.yml`](../../.github/workflows/tauri.yml) | `cache: 'npm'` + `npm ci` | Step 5 |
| [`.github/workflows/codeql.yml`](../../.github/workflows/codeql.yml) | Autobuild (no npm) | Unchanged |
| [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json) | lines 9–10 `beforeBuildCommand: "npm run build"`, `beforeDevCommand: "npm run dev"` | Step 4 |
| [`playwright.config.ts`](../../playwright.config.ts) | line 26 `command: 'npm run preview'` | Step 4 |
| [`README.md`](../../README.md) | 21 matches (German and English sections) | Step 4 |
| [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) | 3 `npm` matches | Step 4 |
| `.npmrc` (root and home) | **Does not exist** | Greenfield for `pnpm-workspace.yaml` |

### Inventory of lifecycle scripts (for `onlyBuiltDependencies`)

Native build targets identified in the dependency graph (pnpm v11 blocks lifecycle scripts by default):

- `@tailwindcss/oxide` — the Rust/NAPI engine of Tailwind v4.
- `esbuild` — postinstall (binary download).
- `@swc/core` — postinstall through `@vitejs/plugin-react-swc`.
- `onnxruntime-node` — a native binary (from `@xenova/transformers` for the Node path; harmless in the browser, but pulled in at install time).
- `core-js` — postinstall (can stay blocked; not required).

---

## 3. Structure of the phases (5 steps)

### Step 1 — lockfile transformation (deterministic switch)

**Goal**: `package-lock.json` → `pnpm-lock.yaml` without version drift.

1. **Pre-commit marker**: `git add -A && git commit -m "pre-agent-phase-1"`.
2. **`packageManager` pin** in [`package.json`](../../package.json): insert after `"type": "module",`:
   ```json
   "packageManager": "pnpm@11.0.0",
   "devEngines": {
     "runtime": {
       "name": "node",
       "version": ">=22.11.0",
       "onFail": "error"
     },
     "packageManager": {
       "name": "pnpm",
       "version": "^11.0.0",
       "onFail": "error"
     }
   },
   ```
   The exact v11 patch version is set with `corepack prepare pnpm@11.0.0 --activate`; `^11.0.0` in `devEngines` allows patch updates.
3. **Lockfile import** (deterministic): `pnpm import` reads `package-lock.json` and generates `pnpm-lock.yaml` with identical resolved versions.
4. **Cleanup**: `rm package-lock.json && rm -rf node_modules`.
5. **Verify gate**: `pnpm-lock.yaml` must exist; `git status` shows 1 added (`pnpm-lock.yaml`), 1 deleted (`package-lock.json`) and 1 modified (`package.json`).

### Step 2 — pnpm v11 configuration

**Goal**: `pnpm-workspace.yaml` as the central carrier of settings (camelCase; replaces the missing `.npmrc`).

1. **Pre-commit marker**: `git add -A && git commit -m "pre-agent-phase-2"`.
2. **Create `pnpm-workspace.yaml`** in the repository root:
   ```yaml
   # pnpm v11 settings (camelCase), replacing a classic .npmrc
   # Single-package repository: no 'packages:' list needed.

   # Supply-chain hardening: a 72 h cooldown for new releases
   minimumReleaseAge: 4320
   minimumReleaseAgeExclude: []

   # Lifecycle scripts: an explicit allowlist (v11 default: blocked)
   onlyBuiltDependencies:
     - "@tailwindcss/oxide"
     - "esbuild"
     - "@swc/core"
     - "onnxruntime-node"

   # Peer dependency resolution: targeted rules instead of shamefully-hoist
   peerDependencyRules:
     allowedVersions:
       react: "19"
       react-dom: "19"
     ignoreMissing:
       - "@types/react"
       - "@types/react-dom"

   # Performance and determinism
   autoInstallPeers: true
   strictPeerDependencies: false
   dedupePeerDependents: true
   resolutionMode: highest

   # Reproducible installs (CI default)
   verifyDepsBeforeRun: warn
   ```
3. **Migration of environment variables** (if used in CI or development): `npm_config_*` → `pnpm_config_*`. **None** were found in the repository; the step is skipped and documented in `README.md`.
4. **Verify gate**: `pnpm config list` shows `minimumReleaseAge=4320`, and `onlyBuiltDependencies` is parsed correctly.

### Step 3 — installing dependencies and resolving conflicts

**Goal**: `pnpm install` runs without errors, and the Vite build resolves all dependencies despite the strict isolation.

1. **Pre-commit marker**: `git add -A && git commit -m "pre-agent-phase-3"`.
2. **Fresh install**: `pnpm install --frozen-lockfile=false` (first iteration, because `peerDependencyRules` may extend the lock).
3. **Approve builds**: go through `pnpm approve-builds` interactively and validate the allowlist against `onlyBuiltDependencies`. If new packages appear, add them to `pnpm-workspace.yaml`.
4. **First verification**:
   - `pnpm exec tsc --noEmit` — TypeScript must be green.
   - `pnpm run build` — the Vite build must pass (main risk: `manualChunks` in [`vite.config.ts`](../../vite.config.ts) lines 222–230 refers to `recharts`, `d3-`, `jspdf`, `html2canvas`, `@xenova/transformers`, `onnxruntime`; the string match on the resolved path keeps working in the pnpm layout, because the paths still contain the package name).
5. **If "Rollup/Vite failed to resolve …"** occurs:
   - Cause 1: a phantom dependency ⇒ declare it as a direct dependency (`pnpm add <package>`).
   - Cause 2: a conflict of peer ranges ⇒ extend `peerDependencyRules.allowedVersions`.
   - Cause 3: a wrongly resolved `manualChunks` path ⇒ adapt `id.includes(...)` in `vite.config.ts` to the pnpm path scheme (`.pnpm/<pkg>@<ver>/...`); probably not needed, because the substring match still applies.
6. **Lockfile refresh**: `pnpm install --frozen-lockfile` (second iteration) must pass without changing the lockfile.
7. **Verify gate**: `pnpm exec tsc --noEmit` ✓, `pnpm run build` ✓, `pnpm run test:ci` ✓.

### Step 4 — modernizing the scripts

**Goal**: all `npm`/`npx` calls → `pnpm`/`pnpm exec`/`pnpm dlx`.

#### 4a) [`package.json`](../../package.json) scripts

```diff
- "test:e2e": "npx playwright test",
- "test:e2e:ui": "npx playwright test --ui",
+ "test:e2e": "pnpm exec playwright test",
+ "test:e2e:ui": "pnpm exec playwright test --ui",
- "predeploy": "npm run lint && npm run typecheck && npm run build",
+ "predeploy": "pnpm run lint && pnpm run typecheck && pnpm run build",
```

> Note: `pnpm exec` (rather than `pnpm dlx`) prefers the locally installed `devDependency` (`@playwright/test`): deterministic and without network.

#### 4b) [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json) lines 9–10

```diff
- "beforeBuildCommand": "npm run build",
- "beforeDevCommand": "npm run dev"
+ "beforeBuildCommand": "pnpm run build",
+ "beforeDevCommand": "pnpm run dev"
```

#### 4c) [`playwright.config.ts`](../../playwright.config.ts) line 26

```diff
-    command: 'npm run preview',
+    command: 'pnpm run preview',
```

#### 4d) Documentation

- [`README.md`](../../README.md) — 21 matches in the German and English sections. Search: `npm ci`, `npm run *`. Replace: `pnpm install --frozen-lockfile`, `pnpm run *`.
- [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) — 3 matches (lines 65–67). Replace them the same way.

#### 4e) Verify gate

- `grep -rE "(npm |npx )" --include="*.{json,ts,tsx,yml,md,Dockerfile}" .` may only match in `node_modules/`, `package-lock.json` (already deleted) or strings that do not belong to build, CI or docs. Correct wrong matches by hand.

### Step 5 — CI/CD and Docker

**Goal**: GitHub Actions and the Dockerfile use Corepack, read `packageManager` from `package.json`, and use a BuildKit cache mount for the pnpm store.

#### 5a) [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml)

Replace the setup steps in **job `ci`**:

```yaml
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup pnpm (read version from package.json)
        uses: pnpm/action-setup@v6
        # No 'version:' field -> reads packageManager from package.json

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint codebase
        run: pnpm run lint

      - name: TypeScript type check
        run: pnpm run typecheck

      - name: Run unit tests with coverage
        run: pnpm run test:ci -- --coverage

      # ... upload-artifact stays unchanged ...

      - name: Build production bundle
        run: pnpm run build
```

> Important: `pnpm/action-setup@v6` comes **before** `setup-node@v4`; otherwise `cache: 'pnpm'` cannot find the pnpm store.

#### 5b) [`.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml)

```diff
       - uses: actions/checkout@v4

+      - uses: pnpm/action-setup@v6
+
       - uses: actions/setup-node@v4
         with:
           node-version: 22
-          cache: npm
+          cache: pnpm

       - name: Install dependencies
-        run: npm ci
+        run: pnpm install --frozen-lockfile

       - name: Install Playwright Browsers
-        run: npx playwright install chromium --with-deps
+        run: pnpm exec playwright install chromium --with-deps

       - name: Build
-        run: npm run build
+        run: pnpm run build

       - name: Run E2E Tests
-        run: npx playwright test
+        run: pnpm exec playwright test
```

#### 5c) [`.github/workflows/tauri.yml`](../../.github/workflows/tauri.yml)

```diff
       - name: Setup Node.js
         uses: actions/setup-node@v4
         with:
           node-version: 22
-          cache: 'npm'
+          cache: 'pnpm'
+
+      - name: Setup pnpm
+        uses: pnpm/action-setup@v6
       # ...
       - name: Install frontend dependencies
-        run: npm ci
+        run: pnpm install --frozen-lockfile
```

> `pnpm/action-setup@v6` must come before `setup-node`; reorder the steps in `tauri.yml` accordingly.

#### 5d) [`.github/workflows/codeql.yml`](../../.github/workflows/codeql.yml)

CodeQL uses autobuild, with no direct npm call. **But** autobuild scans `package.json` and installs with npm if it detects no pnpm configuration. Solution: a manual build step **before** autobuild:

```yaml
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      # ... then autobuild, or replace it explicitly with:
      # - run: pnpm run build
```

#### 5e) [`Dockerfile`](../../Dockerfile)

Migration to multiple stages with Corepack and a BuildKit cache mount:

```dockerfile
# syntax=docker/dockerfile:1.7
# ╔══════════════════════════════════════════════════════════════════╗
# ║  DisinfoDesk — Production Docker Image (pnpm v11)             ║
# ║  Multi-stage: deps → build → nginx                             ║
# ╚══════════════════════════════════════════════════════════════════╝

# Stage 1: dependency layer (cacheable)
FROM node:22-alpine AS deps
WORKDIR /app

# Enable Corepack -> pnpm@11 from the packageManager field
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --frozen-lockfile --prod=false

# Stage 2: build
FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY . .
RUN pnpm run build

# Stage 3: serve
FROM nginx:1.27-alpine AS production
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
RUN chown -R appuser:appgroup /usr/share/nginx/html /var/cache/nginx /var/log/nginx && \
    touch /var/run/nginx.pid && chown appuser:appgroup /var/run/nginx.pid
USER appuser
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:8080/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
```

> Important changes:
> - The header `# syntax=docker/dockerfile:1.7` for BuildKit cache mounts.
> - `corepack enable` replaces a manual installation of pnpm.
> - `--mount=type=cache,id=pnpm,target=/pnpm/store`: the cache survives between builds (decoupled from the layer cache).
> - Three stages (`deps` → `builder` → `production`) for the best layer caching.
> - `pnpm install` replaces `npm ci --ignore-scripts`; lifecycle scripts run only for packages in `onlyBuiltDependencies`.

#### 5f) [`.dockerignore`](../../.dockerignore)

```diff
+# pnpm
+.pnpm-store/
```

#### 5g) Verify gate

- `act -j ci` locally (or a pull request push) → CI green.
- `docker buildx build --no-cache .` → the image builds and is below 100 MB.
- `docker compose up` → the app answers on `:8080`, the health check is green.

---

## 4. Phase 4 execution protocol

After `PLAN APPROVED`:

1. Carry out steps 1–5 in order, **each with a `pre-agent-phase-N` pre-commit**.
2. After each step: the verify gate (see above). If a gate is red: **STOP**, use the graphify context (`graphify update . && graphify query "<why does X break>"`), and propose a plan update.
3. After step 5: `pnpm exec tsc --noEmit && pnpm run lint && pnpm run test:ci && pnpm run build && pnpm run test:e2e`.
4. Final commit: `chore(deps): migrate npm → pnpm v11 (lockfile, CI, Docker)` with a signed trailer.
5. **Graph sync**: `graphify update .` (per the workspace rule).
6. Open a pull request with a migration summary, a list of smoke tests and rollback instructions (`git revert <commit>`, delete `pnpm-lock.yaml`, `npm install`).

---

## 5. Rollback plan (for emergencies)

If step 3 or 5 breaks beyond repair:

```bash
git switch main
git branch -D chore/pnpm-v11-migration
rm -rf node_modules pnpm-lock.yaml pnpm-workspace.yaml
git checkout package.json package-lock.json Dockerfile .github playwright.config.ts src-tauri/tauri.conf.json
npm ci
```

Then: use the graphify context, analyze the cause, revise the plan.

---

## 6. Acceptance criteria (definition of done)

- [ ] `pnpm-lock.yaml` exists, `package-lock.json` is deleted.
- [ ] `pnpm-workspace.yaml` contains all settings from phase 0.
- [ ] `package.json` has `packageManager` and `devEngines.runtime`.
- [ ] No `npm `/`npx ` calls in source code, CI, Docker or the Tauri configuration (exception: README notes on old versions or migration notes).
- [ ] All 4 GitHub workflows use `pnpm/action-setup@v6` without a hard-coded version.
- [ ] Dockerfile: 3 stages, Corepack, BuildKit cache mount.
- [ ] `pnpm exec tsc --noEmit` ✓
- [ ] `pnpm run lint` ✓ (≤300 warnings)
- [ ] `pnpm run test:ci` ✓ (all Vitest tests green, nothing skipped or commented out; see `.cursor/rules/800-testing-standards.mdc`)
- [ ] `pnpm run test:e2e` ✓ (Playwright)
- [ ] `pnpm run build` ✓ (Vite production bundle succeeds)
- [ ] `docker compose up` ✓ and the health check is green
- [ ] `graphify update .` succeeds (workspace rule).
- [ ] README sections (German and English) rewritten for pnpm.

---

## 7. Expected answer

*Historical: the migration is done, and this request no longer applies.*

Answer with `PLAN APPROVED` to start phase 4. Answer with concrete change requests if single steps should be adapted.
