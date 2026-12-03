# Stable `v2.1.0` Release Readiness Assessment (Non-Executing Proposal)

- **Tracking issues:** `#241`, `#180`, `#214` (Audit finding **A-08**)
- **Assessed baseline:** `main` @ `4b815282e9e2a9d5edda124d59bc3a578db8d68a` (+ pending PR `#446` and this PR `#448`)
- **Current manifest version:** `2.1.0-rc.2` (`package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `CHANGELOG.md`, latest tag `v2.1.0-rc.2` @ `feab96e`)
- **Action status:** **PROPOSAL ONLY.** No tag, version bump, changelog cut, or GitHub release mutation has been executed; explicit owner authorization (OD-3) is required before tagging `v2.1.0` or `v2.1.0-rc.3`.

## Executive Summary

Since `v2.1.0-rc.2` (`feab96e`), `main` has integrated major route remasters (`#415`–`#424`), CI parity (`#425`), claim-assessment/analyses refinement (`#426`, `#428`), startup bundle & CSS headroom recovery (`#427`: `85.3%` initial JS, `183.52 kB` CSS), production release gating (`#429`: Pages + GHCR gated on `ci` + `e2e` + `tauri-smoke`), strict test typechecking (`#430`), and catalog freshness fixes (`#447`). Remediation PR `#446` (canonical docs/budget drift protection) and this PR `#448` (traceable build SHA/date) are pending.

## Release Checklist Evaluation (`docs/release_checklist.md`)

| Gate | Status | Verified Evidence / Open Gap |
| --- | --- | --- |
| **Gate 0 — Scope & PRD fit** | `PASS` | Changes align with PRD core goals and owner creative-identity direction (`#302`); `[Unreleased]` tracks user-visible changes. |
| **Gate 1 — Security & data integrity** | `PASS` | Zero secrets in repo/env; KeyVault AES-256-GCM; IndexedDB AES-GCM + gzip; exact-host CSP + tests; SHA-pinned Actions; `pnpm audit --prod` = 0 vulns (3 moderate build-time only in `workbox-build > glob/minimatch`); CodeQL + Socket + GitGuardian green. |
| **Gate 2 — Correctness & determinism** | `PASS` | `1,686+` unit/integration tests green; `typecheck` + `typecheck:tests` 0 errors; `A-02` cross-theory stale analysis fixed & regression-tested (`#428`); live Pages `sw.js` hashes deterministic. |
| **Gate 3 — Architecture & maintainability** | `PASS` | Clean service/UI/store boundaries; CodeScene quality gates enforced on PRs; file sizes tracked (`A-16`, max 700 lines). |
| **Gate 4 — UX, a11y & creative identity** | `PARTIAL` | Core routes remastered with visual evidence; contrast & motion tests pass; broader all-route WCAG 2.2 AA sweep (`A-10` / WP-9) and `WhatsNewModal` 320px/Card flex polish queued next. |
| **Gate 5 — Performance & stability** | `PASS` | Initial JS `980,503 / 1,150,000 B` (`85.3%`, `169.5 kB` headroom); CSS `183.52 / 200 kB` (`25.16 kB` gz); Lighthouse CI green; both `dist` and `dist-root` verified offline. |
| **Gate 6 — Documentation & traceability** | `PARTIAL` | Canonical docs/budget drift guard is pending in PR `#446`; in-app + exported build SHA/date is pending in this PR (`#448` / `A-08`). Final `[Unreleased]` → `[2.1.0]` cut & `docs/releases/2.1.0.md` wait for owner tag authorization. |
| **Gate 7 — CI/CD & desktop rehearsal** | `UNVERIFIED (desktop tag workflow)` | `ci-cd.yml` now gates Pages & GHCR on `ci` + `e2e-main` + `tauri-smoke-main` (`#429`). Full multi-platform `tauri.yml` `workflow_dispatch` rehearsal on the final release SHA has not been run yet. |

## Explicit `UNVERIFIED` / Owner-Reserved Items

1. **Multi-platform desktop rehearsal (`tauri.yml` via `workflow_dispatch`):** `UNVERIFIED` on final release candidate SHA — must be run and annotations inspected before tagging `v2.1.0` (Gate 7).
2. **Ollama from HTTPS GitHub Pages (`D-4` / `A-13`):** `UNVERIFIED` — requires owner manual verification on real desktop browsers against local Ollama.
3. **Release target & tag authorization (`OD-3`):** Owner decides between cutting `v2.1.0-rc.3` (rehearsal candidate before promoting over defective `v2.0.2` Latest) vs. promoting directly to stable `v2.1.0` after `tauri.yml` rehearsal passes.
4. **Recommended sequence before tagging:** Merge `#446` and this PR (`#448`); then, upon owner authorization, cut `CHANGELOG.md` + `docs/releases/<version>.md` (and any authorized version bump) on `main`; then run `tauri.yml` `workflow_dispatch` on that resulting `main` SHA and tag the exact same SHA once green.
