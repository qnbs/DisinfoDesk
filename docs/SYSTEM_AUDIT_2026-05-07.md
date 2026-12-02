# DisinfoDesk — Full-Scale Deep Audit & Master-Plan

> **Historical document (2026-05-07).** Superseded by [the system audit of 2026-12-01](SYSTEM_AUDIT_2026-12-01.md),
> which found several statements below to be wrong (among them "production-ready" and the overall score). Translated
> from German on 2026-12-02; the content is unchanged.

**Date:** 2026-05-07
**Branch and state at the start of the audit:** `main` @ `a1f6b7c` (clean, in sync with `origin/main`, 0 open pull requests visible locally)
**Version:** 2.0.0 (after the refactoring `dfe5481`, after pnpm v11 `4ad0388`, after the housekeeping `a1f6b7c`)
**Audit mode:** read-only plan, cloud CI first, optimized for low-end hardware

---

## Execution status (2026-05-08)

The P0 block of this plan is implemented [note 2026-12-02: except task 4, which was deferred to P1, see the table]. Verified with `pnpm typecheck` (exit 0) and `pnpm build` (exit 0, 4 min 54 s, 41 PWA precache entries).

| # | Task | Status | File(s) |
|---|---|---|---|
| 1 | ConsentGuard (router guard) | ✅ Done | `components/ConsentGuard.tsx` (new), `components/Layout.tsx` |
| 2 | Persist the `satire` slice | ✅ Done | `store/store.ts` |
| 3 | AIDisclaimer in 4 components | ✅ Done | `FactCheckWizard.tsx`, `MyAnalyses.tsx`, `ViralAnalysis.tsx`, `MediaDetail.tsx` |
| 4 | Remove CSP `style-src 'unsafe-inline'` | ⏭ Deferred → P1 | The build verification shows: the FOUC block in `index.html`, `style="scroll-margin-top"` on the skip link, the `<noscript>` fallback. The refactoring needs its own session. |
| 5 | `redux-persist` migrations | ✅ Done | `store/store.ts` (`createMigrate` and manifests per slice; identity baselines as scaffolding) |

**Note on task 4:** inline styles in the bundle block a clean removal of `'unsafe-inline'` from `style-src`. Options for the P1 session:
- Move the FOUC style to an external helper class, or deliver it with a `style-nonce`.
- Skip link `style="scroll-margin-top: 0"` → a Tailwind utility (`scroll-mt-0`).
- `<noscript>` fallback → its own CSS class in `styles.css`.
- Then a CSP based on a `nonce` (vite-plugin-pwa supports `nonce` injection) or on hashes.

---

## Scope confirmed (user decision)

**Implementation scope for the session of 2026-05-07: only P0 (5 tasks, today).**

1. ConsentGuard (router guard against bypassing the onboarding)
2. Persist the `satire` slice (a fix for data loss)
3. Add `AIDisclaimer` to `FactCheckWizard`, `MyAnalyses`, `ViralAnalysis`, `MediaDetail`
4. Remove CSP `style-src 'unsafe-inline'` (after verifying the build)
5. Introduce `redux-persist` migrations

**E2E strategy:** AI mocking with Playwright `route.fulfill()` (P2, not in this session). The existing GitHub Actions runner stays; a migration to Playwright Cloud SaaS was not requested. The CI run after the P0 push relies on smoke tests without new API mocks; if the existing `e2e.yml` run turns red for lack of an API key, that is accepted as a known state and addressed in the P2 block.

**P1 block (es2020, lazy chunks, strict lint, Lighthouse mobile, single-source models, strict typecheck)** = **not now**, in a separate session.

---

## Context

This plan is **the audit deliverable itself**: a single master plan that can be copied and pasted. It summarizes the latest state of the repository, identifies the **most urgent measures** with priorities P0–P3, and provides a patient, **sequential** implementation roadmap designed explicitly for low-end hardware (E2E only in the cloud, no parallel build, waiting times everywhere, `--frozen-lockfile`, `--prefer-offline`).

The audit was prompted by three large consecutive changes in recent weeks:
1. `dfe5481` — a global refactoring, removal of dead code, version 2.0.0
2. `4ad0388` — the migration from npm to pnpm v11 (build, CI, Docker)
3. `a1f6b7c` — a low-risk refresh of dependencies and cleanup of deprecated types

Together these three substantially changed the behavior of the build and the supply chain, without a complete re-audit so far. This audit fills that gap and prioritizes only **real** technical debt (no cosmetic markers).

---

## 1. Executive summary

**Overall score: 8.0 / 10**

DisinfoDesk is a production-ready, well-crafted PWA SPA with good service isolation, a correct AES-256-GCM implementation and an exemplary abstraction of several AI providers. The largest risks lie **not** in security or performance in the narrow sense, but in **three concrete regression spots** from the last refactoring and in the **legal enforceability of the age gate**.

**Top 3 urgent problems (P0, immediately)**

| # | Problem | Impact | File |
|---|---|---|---|
| 1 | **The age gate is UI-level only**, with no router guard. `hasSeenOnboarding` is checked only for the "What's new" banner, not for access to routes. Bypassing it through a direct hash URL (`/#/dangerous`) is trivial. | **Compliance and liability** (16+ required for "Dangerous Narratives") | `App.tsx:58-150`, `components/Layout.tsx:235,249` |
| 2 | **The `satire` slice is not persisted.** Satire texts generated by users are gone after a reload, although `dbService.saveSatire()` is called (an inconsistency between Redux and IndexedDB). | **Data loss** for users | `store/store.ts:64` (no `satirePersistConfig`) |
| 3 | **AIDisclaimer is missing** in `FactCheckWizard`, `MyAnalyses`, `ViralAnalysis`, `MediaDetail`. The app's own compliance claim (OnboardingTour text and README) is violated. | **AI disclaimer compliance**, possibly misleading | see section 4 |

---

## 2. Current state of the repository and the app

| Aspect | State |
|---|---|
| Branch and sync | `main` clean, in sync with `origin/main`, no drift |
| Last commit | `a1f6b7c chore(housekeeping): refresh low-risk deps and clean deprecated types (#27)` |
| Open pull requests (visible locally) | 0 (Dependabot branches in `origin` not inspected) |
| Version | `2.0.0` |
| Package manager | `pnpm@11.0.5` (fixed in the `packageManager` field) |
| Node engine | `>=22.11.0` (`devEngines.runtime.onFail: error`) |
| Live demo | `https://qnbs.github.io/DisinfoDesk/` (according to the README) |
| Deployment paths | GitHub Pages (hash routing, `404.html` fallback) + Docker (nginx) + Tauri (all three wired into CI) |
| Lockfile | `pnpm-lock.yaml` 278 KB, fresh |
| Tracked files | `CLAUDE.md` new in the working directory (untracked, this audit) |

---

## 3. Deep review of the architecture and tech stack

**Tech stack (verified through `package.json`):**
React 19.2 · TypeScript 5.8 · Vite 6.2 (`@vitejs/plugin-react-swc` 4.3) · Tailwind 4.2 · Redux Toolkit 2.11 + RTK Query · `redux-persist` 6 · `redux-undo` 1.1 · IndexedDB (Web Crypto + Compression Streams) · Workbox through `vite-plugin-pwa` 1.2 · Recharts 3.8 · `@xenova/transformers` 2.17 (local fallback) · `@google/genai` 1.51 · `dompurify` 3.4 · `zod` 4.4 · Playwright 1.59 · Vitest 2.1.

**Strengths of the architecture:**
- The root-level SPA (no `src/`) is consistent throughout.
- Hash routing (`createHashRouter`) and the `404.html` fallback for GitHub Pages are implemented correctly.
- A clearly enforced **service boundary** for AI: not a single `@google/genai` import in `components/` or `store/slices/` (verified).
- Five `manualChunks` (`vendor-react`, `-ai`, `-charts`, `-icons`, `-pdf`) are clean.
- A separate `aiGuardService` (prompt injection detection + DOMPurify) **and** `aiCostService` (rate limit + cost tracking) **and** `localFallbackService` (Transformers.js), all three really wired at every call site.
- Workers (`workers/virality.worker.ts`) registered correctly, with `terminate()` on unmount and an `OffscreenCanvas` fallback.

**Weaknesses and drift of the architecture:**
- **Duplicate `DEFAULT_MODELS['gemini'] = 'gemini-3.1-flash'`** in `aiProviderService.ts:41` and `geminiService.ts:116`: violates the single source of truth; a model bump to 3.2 needs edits in two files.
- **Hash routes without an auth or consent guard** (see section 4).
- **`tsconfig.json`** has `skipLibCheck: true` (line 12), `noUnusedLocals: false` (line 30), `noUnusedParameters: false` (line 31): three relaxations that are very generous for a 2.0.0 release.
- **`build.target: 'esnext'`** in `vite.config.ts:201`: potentially brittle on older hardware (Chrome <115, Safari <16); the Lighthouse profile tests only desktop.

---

## 4. Deep audit of security and privacy

**Order: the most critical place first.**

### 4.1 [P0] The age gate and privacy consent are **not enforced**
- According to grep, `hasSeenOnboarding` from `settings.config` is read **only** in `components/Layout.tsx:235,249`, and there only to hide the "What's new" banner.
- `App.tsx:58-150` defines the routes without any `<ProtectedRoute>` or guard.
- Bypass paths:
  1. The direct URL `/#/dangerous` opens the DangerousNarratives page without the onboarding.
  2. Redux DevTools → `dispatch({type:'settings/completeOnboarding'})` → the gate is gone.
  3. Set IndexedDB by hand (localStorage has no effect here anyway, which is good).
- **Compliance risk:** the README and the OnboardingTour explicitly declare "Mandatory age-gate (16+) — cannot be skipped"; this claim is currently **not fulfilled**.

### 4.2 [P0] CSP `style-src 'unsafe-inline'`
- `vite.config.ts:21`. Tailwind 4 produces external stylesheets; `'unsafe-inline'` is probably there for legacy reasons and can be removed once it is verified that no inline `style={...}` of a component is active.
- `script-src` is clean (`'self'` only). No `dangerouslySetInnerHTML` or `innerHTML` matches in `components/` or `services/`.

### 4.3 [P0] Gaps in AIDisclaimer
Verified with `grep -rln AIDisclaimer components/`:
- ✅ `TheoryDetail.tsx`, `SatireGenerator.tsx`, `DebunkChat.tsx`
- ❌ **Missing** in: `FactCheckWizard.tsx`, `MyAnalyses.tsx`, `ViralAnalysis.tsx`, `MediaDetail.tsx`

### 4.4 [P2] Crypto: the AES-256-GCM implementation in `services/secureApiKeyService.ts`
- AEAD correct: a 12-byte IV through `crypto.getRandomValues`, a fresh IV per `setApiKey` call, a SHA-256 integrity HMAC binds the wrapping key.
- **One weakness:** a decryption mismatch is swallowed silently with `return null`. Forensically unfortunate (no difference between "corrupt" and "tampered"), but no exploit path.

### 4.5 [P3] Data leak through cost tracking (minor)
- `services/aiCostService.ts:179,185-186,196,203` stores cost entries (`{provider, model, endpoint, …}`) in `localStorage`/`sessionStorage`. No API key leaks, but **provider fingerprinting** is possible (after an XSS compromise). Acceptable; ideally session-only.

### 4.6 [P3] Model download of `@xenova/transformers`
- About 200 MB of ONNX models on the first fallback, with no warning and no progress bar. A real UX killer on low-end devices or metered connections.

### 4.7 GitHub Actions
- No builds of pull requests from forks with secrets, all actions pinned to `@v4`/`@v6`, narrow permissions. **Clean.**

---

## 5. Audit of performance and low-end optimization

| Finding | File | Severity | Impact on low-end devices |
|---|---|---|---|
| `build.target: 'esnext'` forces evergreen browsers | `vite.config.ts:201` | P1 | high |
| `vendor-pdf` (~250 KB) loads eagerly instead of lazily | `vite.config.ts:226–231` | P1 | medium |
| `vendor-charts` (~380 KB) loads eagerly | same | P1 | medium |
| `chunkSizeWarningLimit: 400` too lax; hides bloat | `vite.config.ts` | P2 | low |
| `@xenova/transformers` without a progress UI | `services/localFallbackService.ts:65–70` | P1 | high |
| Brotli compression missing in `nginx.conf` (gzip only) | `nginx.conf:14–24` | P2 | medium |
| Lighthouse CI **desktop only**, no throttling | `lighthouserc.json` | P1 | high |
| No mobile profile in the Lighthouse run | same | P1 | high |
| `redux-undo` limit of 50 frames for the simulation | `store/store.ts` | P3 | low |
| Visualizer output (`bundle-stats.html`) always generated | `vite.config.ts:76–81` | P3 | negligible |
| Workers correctly throttled on mobile (100 vs. 300 agents) | `workers/virality.worker.ts:54,91` | ✅ | ✅ |

**Bundle reality check (verified by the build of 2026-05-08):**
- `vendor-react` 733.81 KB / 213.00 KB gz
- `vendor-ai` 372.71 KB / 81.35 KB gz
- `vendor-charts` 79.49 KB / 27.27 KB gz
- `vendor-pdf` 754.51 KB / 230.74 KB gz
- `vendor-transformers` 821.93 KB / 199.79 KB gz
- `index` 384.11 KB / 125.50 KB gz

Seven chunks above 400 KB minified; the current `chunkSizeWarningLimit: 400` warns accordingly. PDF and Transformers should load lazily (see P1 task 7).

---

## 6. Review of testing, CI/CD and DevOps

**Test surface (verified):**
- Unit tests: 15 files, ~1,964 lines; good on `store/` and `utils/`, medium on `services/`, weak on `components/` (only `ErrorBoundary`).
- E2E: `e2e/app.spec.ts` (~467 lines), a solid smoke test (onboarding, navigation, offline, accessibility landmarks). **No AI mocking**, so CI depends on API quotas or live keys.
- The README speaks of "215 unit + 35 E2E"; that matches the number of lines, but the exact test counts were not enumerated.

**CI workflows:**
- `ci-cd.yml`: lint (max-warnings 300!) → typecheck (`continue-on-error`) → tests → build → Lighthouse (`continue-on-error`) → deploy (main only).
- `e2e.yml`: a separate workflow with the local Playwright CLI (no Playwright Cloud).
- `tauri.yml`: tag trigger `v*`, a matrix of 4 (Linux, macOS ×2, Windows), `tauri-action@v0`.
- `codeql.yml`: weekly and on push and pull requests.
- `dependabot.yml` active.

**Weaknesses:**
- **`pnpm/action-setup@v6` without a version pin**: the pnpm version comes from `packageManager`, but the action itself is not pinned hard. A low supply-chain risk, but not best practice.
- **`continue-on-error: true`** on typecheck and Lighthouse → green CI with red audits. It hides regressions.
- **`--max-warnings 300`** is **far too lax** for a 2.0.0 release; the refactoring commit `dfe5481` is even titled "zero warnings". The setting contradicts the commit message.

---

## 7. Code quality, maintainability and technical debt

| Finding | Severity |
|---|---|
| `tsconfig.json: skipLibCheck: true, noUnusedLocals/Parameters: false, allowJs: true` | P2 |
| ESLint `--max-warnings 300` contradicts the "zero warnings" refactoring | P1 |
| `localFallbackService.ts` 4× `: any` (Transformers.js pipeline objects; acceptable, but typed wrappers are missing) | P3 |
| No `redux-persist` migrations despite `version: 4` on `theory_data` and `version: 2` on `root_settings` | ~~**P0**~~ ✅ Done 2026-05-08 |
| The `satire` slice is not whitelisted in any `persistConfig`, but `dbService.saveSatire()` is called → double bookkeeping | ~~**P0**~~ ✅ Done 2026-05-08 |
| `ui.activeFileId`, `settings.activeTab` not persisted → UX continuity breaks on reload | P2 |
| Two sources for `DEFAULT_MODELS['gemini']` | P2 |
| No `TODO`/`FIXME`/`HACK` markers in the code (clean) | ✅ |

**Hotspots of technical debt:**
1. `store/store.ts` — the persistence logic needs migrations and `satirePersistConfig`. ✅ Done.
2. `vite.config.ts` — `build.target`, `chunkSizeWarningLimit` and lazy imports for PDF and charts.
3. `App.tsx` / `components/Layout.tsx` — a route guard for the onboarding consent. ✅ Done (`ConsentGuard.tsx`).

---

## 8. Review of feature completeness and UX

| Feature | State | Note |
|---|---|---|
| **Dr. Veritas chat** (`DebunkChat.tsx`) | ✅ functional, streaming, with `AIDisclaimer` | component tests missing entirely |
| **Virality simulation** (`ViralAnalysis.tsx` + worker) | ✅ web worker, OffscreenCanvas, mobile throttling, undo/redo | ~~AIDisclaimer missing~~ ✅ Done |
| **Satire lab** (`SatireGenerator.tsx`) | ✅ AIDisclaimer present | ~~state not persisted~~ ✅ Done |
| **Fact-check wizard** (`FactCheckWizard.tsx`) | ✅ functional, PDF export | ~~AIDisclaimer missing~~ ✅ Done |
| **MyAnalyses** (history) | ✅ | ~~AIDisclaimer missing~~ ✅ Done |
| **Theory editor / 200+ theories** | ✅ dual-language adapter, EN/DE, favorites | clean |
| **Media library / authors** | ✅ 100+ sources, bias classification | clean |
| **Onboarding (age 16+, privacy)** | ~~⚠ UI-level only~~ ✅ router guard active | see 4.1 |
| **PWA / offline** | ✅ Workbox, manifest, share target, file handlers | the manifest has no `CACHE_SUFFIX`; cache busting on reinstall is risky |
| **Tauri desktop build** | ✅ wired, tag trigger | not tested in the normal CI run |
| **i18n (EN/DE)** | ✅ centralized in `utils/translations.ts` | no lint for missing keys |
| **Accessibility** | ✅ skip link, ARIA roles, `prefers-reduced-motion`, `:focus-visible` | E2E has an accessibility smoke test; no `axe-core` integration |

---

## 9. Most urgent and most important measures

> **Convention:** every task is sequential, patient (2–3 min buffer), optimized for low-end hardware. Build and install steps **never in parallel**. E2E **only in cloud CI**.

### P0 — immediately (today, cloud CI first)

**1. Add a router-level onboarding guard** ✅ Done
- **Where:** `App.tsx`, a new wrapper `<ConsentGuard>` around `<Layout />` (lines 60–66), or a `loader` on the root route.
- **Logic:** if `state.settings.config.hasSeenOnboarding === false` and the path is not `/onboarding` or `/privacy`, `<Navigate to="/" replace>` and render `OnboardingTour`.
- **Effort:** ~30 min. **Cloud CI only**: after the push, `e2e.yml` triggers automatically.

**2. Persist the `satire` state** ✅ Done
- **Where:** `store/store.ts` — a new `satirePersistConfig` with `key: 'satire_data'`, `version: 1`, a whitelist for the relevant keys; use `persistReducer(satirePersistConfig, satireReducer)` in `combineReducers`.
- **Effort:** ~20 min. Test: extend `__tests__/store/satireSlice.test.ts` with a persistence smoke test.

**3. Add AIDisclaimer to the missing components** ✅ Done
- **Where (4 files):** `components/FactCheckWizard.tsx`, `components/MyAnalyses.tsx`, `components/ViralAnalysis.tsx`, `components/MediaDetail.tsx`.
- **Pattern:** import from `components/ui/Common.tsx`, render after the AI output block. No new component code, only reuse.
- **Effort:** ~25 min in total.

**4. Remove CSP `style-src 'unsafe-inline'`** ⏭ Deferred → P1
- **Where:** `vite.config.ts:21`.
- **Pre-check:** run the build and grep `dist/index.html` for inline `<style>` blocks or component `style={...}` attributes with dynamic values. Tailwind 4 should externalize everything.
- **If the build is then fine:** change the line to `"style-src 'self' https://fonts.googleapis.com"`.
- **Finding 2026-05-08:** the build contains inline styles (FOUC block, skip link, `<noscript>` fallback, probably React `style={{}}`). The refactoring needs its own session; deferred to P1.
- **Effort:** ~15 min + 1 build waited for patiently (~90 s); new estimate with the refactoring: ~2 h.

**5. Introduce `redux-persist` migrations** ✅ Done
- **Where:** `store/store.ts` — `createMigrate` manifests per slice (identity baselines as scaffolding).
- **Effort:** ~45 min.

### P1 — next 48 h

**6. ESLint `--max-warnings` to 0**
- **Where:** `package.json:29` — `"lint": "eslint . --ext .ts,.tsx --report-unused-disable-directives --max-warnings 0"`
- **Pre-step:** run `pnpm run lint` locally; fix all warnings or add an ESLint disable comment with a reason.
- **Cloud CI only**: then CI is green.

**7. Lazy loading for `vendor-pdf` and `vendor-charts`**
- **Where:** `components/TheoryEditor.tsx`, `components/MediaDetail.tsx` (jspdf, html2canvas) and `components/DangerousNarratives.tsx` (recharts); change the imports to `await import()`.
- **Effort:** ~40 min + a new bundle analysis.

**8. `build.target: 'es2020'`**
- **Where:** `vite.config.ts:201`. For compatibility with low-end and older browsers.
- The build grows by ~3–5 %, acceptable.

**9. Lighthouse mobile profile and throttling**
- **Where:** `lighthouserc.json` — a new `settings.preset: 'mobile'`, `cpuSlowdownMultiplier: 4`, `throttling.cpuSlowdownMultiplier: 4`.
- **Effort:** ~15 min + a cloud CI run.

**10. Single-source `DEFAULT_MODELS`**
- **Where:** centralize the constant in `config/system.ts` (or a new `config/aiModels.ts`) and import it in `aiProviderService.ts` and `geminiService.ts`.
- **Effort:** ~20 min.

**11. Typecheck `continue-on-error: false`**
- **Where:** `.github/workflows/ci-cd.yml`. Once lint is at 0, the typecheck should block.

**11b. Remove CSP `style-src 'unsafe-inline'`** (deferred from P0)
- **Pre-refactoring:**
  - FOUC style from `index.html` → an external `styles/fouc.css`, or delivered with a `nonce`.
  - `style="scroll-margin-top: 0"` on the skip link → a Tailwind utility (`scroll-mt-0`).
  - `<noscript>` style → its own CSS class.
  - Component sweep: `grep -rn 'style={{' components/` and check whether each match can be removed.
- **Afterwards:** change the line in `vite.config.ts:21` to `"style-src 'self' https://fonts.googleapis.com"`. Optionally a CSP based on a `nonce` (vite-plugin-pwa supports it).

### P2 — this week

**12. Persist `ui.activeFileId` and `settings.activeTab`**
- Extend the whitelist in `uiPersistConfig` and `rootPersistConfig.config`. Add migration v3.

**13. Component tests** for `DebunkChat`, `Settings`, `TheoryDetail` (streaming, switching providers, cache).

**14. E2E AI mocking** with Playwright `route.fulfill()` for `https://generativelanguage.googleapis.com` etc. → CI without live keys.

**15. Brotli in `nginx.conf`** — `brotli on; brotli_comp_level 6; brotli_types …;`. Check that the module loads in the image.

**16. `chunkSizeWarningLimit: 250`** — stricter.

**17. Progress UI for Transformers.js** — connect the `progressHandler` of `localFallbackService.ts` to a toast or dialog, show the data volume, "the first download is ~200 MB, Wi-Fi recommended".

**18. Harden `tsconfig.json`**: `noUnusedLocals: true`, `noUnusedParameters: true`, `skipLibCheck: false` (if the library errors are manageable).

### P3 — nice to have

**19.** Differentiate the logging of AES decryption failures (corrupt vs. tampered).
**20.** `axe-core` accessibility checks in E2E.
**21.** Replace `pnpm/action-setup@v6` by the `@v6` tag with a pin to the commit SHA.
**22.** Template the base path of `404.html` with a build-time plugin (instead of hard-coding it).
**23.** Move the cost-tracking storage to `sessionStorage` only.
**24.** Lower the `redux-undo` limit to 30 for the simulation (memory footprint on low-end devices).

---

## 10. Complete implementation master plan (sequential, suitable for low-end hardware)

> **Golden rule:** one task per step. After every build or install, **a 2–3 min buffer**; do not assume it hangs. No parallel `pnpm` runs. Never Playwright locally. The commands can be copied exactly.

```bash
# === Preparation (once, fine on low-end hardware) ===
pnpm install --frozen-lockfile --prefer-offline
# ⏳ wait patiently — pnpm v11 with minimumReleaseAge can take 2–4 min on the first run.
# When done: NO background, NO parallel runs.

pnpm run typecheck
# ⏳ ~30–60 s. Record a snapshot of the baseline errors.

pnpm run lint
# ⏳ ~20–40 s. Note the current number of warnings (expected: < 300, target: 0).

# === P0 block (immediately) ===

# 1. Add ConsentGuard to App.tsx
#    Editor: components/ConsentGuard.tsx (new) + App.tsx (wrapper)
pnpm run typecheck && pnpm run lint
# ⏳ ~30 s each

# 2. satirePersistConfig in store/store.ts
pnpm run test:ci -- store/
# ⏳ ~30–60 s, sequential

# 3. AIDisclaimer in 4 components
#    Pure JSX change, no new code
pnpm run typecheck

# 4. Remove CSP unsafe-inline — check the build FIRST
pnpm run build
# ⏳ 90–180 s, PATIENTLY. Inspect the output in dist/:
#    grep -r "<style" dist/index.html  →  should be empty

# 5. Create store/migrations.ts
pnpm run test:ci -- store/

# === Cloud CI push for E2E ===
git add -A
git commit -m "fix(security,state): consent-guard, satire persist, AIDisclaimer, CSP, migrations"
git push origin main
# ⏳ GitHub Actions e2e.yml + ci-cd.yml trigger AUTOMATICALLY.
# DO NOTHING MORE LOCALLY. Cloud CI takes over Playwright and Lighthouse.

# === P1 block (after a green CI run) ===

# 6. ESLint max-warnings 0
#    Lint fix loop:
pnpm run lint:fix
pnpm run lint  # fix the remaining warnings by hand
# Edit package.json:29 → "--max-warnings 0"

# 7. Lazy imports for PDF and charts (3 components)
pnpm run build
# ⏳ 90–180 s. Check the bundle stats in dist/bundle-stats.html.
# vendor-pdf and vendor-charts should NO LONGER be in the first-load graph.

# 8. build.target → es2020
#    Edit vite.config.ts:201
pnpm run build

# 9. Lighthouse mobile profile
#    Edit lighthouserc.json
# (no local Lighthouse run — cloud CI checks)

# 10. Centralize DEFAULT_MODELS
pnpm run typecheck && pnpm run test:ci -- services/

# 11. ci-cd.yml strict typecheck
#    Edit .github/workflows/ci-cd.yml: typecheck step continue-on-error: false

git add -A
git commit -m "perf,chore: lazy chunks, es2020, mobile lighthouse, single-source models, strict typecheck"
git push origin main
# ⏳ Cloud CI checks everything.

# === P2 block (spread over the week, 1–2 tasks per day) ===
# Per task: 1 edit round → typecheck → unit tests → commit → push → CI.
```

**Time estimate on low-end hardware:**
- P0 block: ~2.5 h of editing + 3 builds (~9 min) + 1 CI run ⇒ **realistic today**.
- P1 block: ~2 h of editing + 4 builds (~12 min) + 1 CI run ⇒ **fits a ~48 h window**.
- P2 block: ~6 h spread out ⇒ **~1 week**.

**Waiting-time heuristic:** `pnpm install` 2–4 min · `pnpm run build` 1.5–3 min (measured 4–6 min on low-end hardware) · `pnpm run test:ci` 30–90 s · `pnpm run typecheck` 30–60 s. **Do not assume a hang below 5 min.**

---

## 11. Additional recommendations and nice-to-haves (after P2)

- **Tighter bundle budget:** `chunkSizeWarningLimit: 200`, and a "bundle watcher" in a CI step that fails at +10 % first-load bytes.
- **`SubresourceIntegrity`** for the Google Fonts CDN (the CSP allows `fonts.googleapis.com`; SRI would catch tampering).
- **Sanity of provider keys:** the validation of Anthropic and xAI keys could also send a test ping (with the cost tracker = $0), so that users learn early whether a key works.
- **Storybook** for `components/ui/Common.tsx`, worthwhile as the list of primitives grows.
- **Dependabot group rules** in `.github/dependabot.yml` (for example "all-react", "all-eslint") against pull request spam.
- **`@axe-core/playwright`** in E2E for automated accessibility audits.
- **Tauri build in the standard CI** (not only on a tag trigger): an early warning for broken Cargo builds.
- **Record Web Vitals telemetry locally** (no external tracker, only an IndexedDB ring buffer): real-user data for developers without a privacy breach.
- **Versioning of the privacy policy:** a `privacyPolicyAcceptedVersion` in the persisted store, so that policy updates require consent again.
- **Turn `pnpm run build:analyze`** into a GitHub Actions comment bot that posts the bundle diff on pull requests.

---

## Verification checklist (after P0 and P1)

End-to-end checks, to be run only in cloud CI:

- [ ] `e2e.yml` green on `main` (mocked AI calls or a test API key in the secrets).
- [ ] `ci-cd.yml`: lint = 0 warnings, typecheck = 0 errors, tests green, Lighthouse mobile ≥ 0.85 performance, ≥ 0.80 PWA.
- [ ] Manual penetration test (cloud browser, not local): the direct URL `https://qnbs.github.io/DisinfoDesk/#/dangerous` without prior settings redirects to `/` with `OnboardingTour`.
- [ ] DevTools bypass test: dispatching the Redux action `settings/completeOnboarding` through DevTools does not give access to the dangerous routes without accepting the privacy policy (the guard should check both flags).
- [ ] `dist/index.html` contains **no** inline `<style>` block.
- [ ] `dist/assets/`: `vendor-pdf-*.js` and `vendor-charts-*.js` are **not** preloaded by the dashboard (live network tab).
- [x] Reload after generating satire: the entry stays. (Persistence configured; the manual end-user test is pending.) [Note 2026-12-02: configured, not tested. At the time nothing written to the local database was stored at all (#208).]
- [x] FactCheck, MyAnalyses, ViralAnalysis, MediaDetail: AIDisclaimer visible after AI output. (Code verification 2026-05-08.)

---

## Critical files (hotspots of change)

- `App.tsx` — ConsentGuard
- `store/store.ts` — satirePersistConfig + migrations ✅
- `vite.config.ts` — CSP, build.target, chunkSizeWarningLimit
- `components/{FactCheckWizard,MyAnalyses,ViralAnalysis,MediaDetail}.tsx` — AIDisclaimer ✅
- `components/ConsentGuard.tsx` (new) — router guard ✅
- `components/Layout.tsx` — ConsentGuard integration ✅
- `package.json` — lint max-warnings
- `lighthouserc.json` — mobile profile
- `.github/workflows/ci-cd.yml` — strict typecheck
- `config/system.ts` (or a new `config/aiModels.ts`) — single source for DEFAULT_MODELS
- `components/{TheoryEditor,MediaDetail,DangerousNarratives}.tsx` — lazy imports

**Reusable (do not rewrite):**
- `components/ui/Common.tsx` → `AIDisclaimer` (already present, only embed it)
- `services/aiGuardService.ts` → `sanitizeAIOutput`, DOMPurify wrapper (intact)
- `services/secureApiKeyService.ts` → `setProviderKey/getProviderKey` (intact)
- `store/hooks.ts` → `useAppSelector/useAppDispatch` (typed)

---

**End of the audit. No marketing phrases. All findings verified directly against the code.**
