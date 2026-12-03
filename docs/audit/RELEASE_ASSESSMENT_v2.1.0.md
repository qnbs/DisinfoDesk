# `v2.1.0` Release Readiness Assessment — 2026-12-03 Reassessment

**Decision: HOLD before versioning or publication.** The owner has authorized a qualified release, but the remaining release evidence below is incomplete. The app version is still `2.1.0-rc.2`; no release tag or version change has been made.

**Current baseline:** `main` at `7014679d8d3fcf3bc47d675b297d09ef0326b308` (PR #453 merge). The PR correction head was `18e57da1e39b1652149533b3c0111f1c108538dc`.

## Verified integration and deployment

- PR [#453](https://github.com/qnbs/DisinfoDesk/pull/453) merged after its required checks passed and its applicable review threads were resolved. Exact-head CI, E2E, Linux Tauri smoke, CodeQL, supply-chain checks and the remote CodeScene delta passed.
- Main [CI/CD run 47187480161](https://github.com/qnbs/DisinfoDesk/actions/runs/47187480161) completed successfully, including CI, E2E and Linux Tauri smoke.
- The run deployed GitHub Pages. The served application bundle reports build `7014679`, version `2.1.0-rc.2`, dated `2026-12-03`.
- The run pushed `ghcr.io/qnbs/disinfodesk:latest` and `:7014679`, with manifest digest `sha256:c29bbc4780fd07d55c5d7b78af703ec718a1a88ab5785fc88285f4b575a8ed25`.
- Local and hosted coverage passed at the corrected PR head. Local coverage was 95.93% lines, 94.09% statements, 94.69% functions and 84.89% branches. The measured bundle was 999,355 JavaScript bytes and 184.92 kB CSS, within the current 1,150,000-byte and 200-kB budgets.

## Current release gates

| Gate | Status | Evidence and remaining work |
| --- | --- | --- |
| Scope and changelog | `PARTIAL` | The merged subset is documented. This documentation consolidation is still in an unmerged worktree; reconcile all changes since `v2.1.0-rc.2` and merge the documentation PR before cutting release notes. |
| Security and data integrity | `PARTIAL` | PR security and supply-chain checks passed. `pnpm audit --prod` on this baseline found no known production vulnerabilities. GitHub has two open moderate `minimatch` alerts in development scope only (Dependabot #152 and #159). Recheck the audit on the final versioned candidate and complete migration/upgrade checks using synthetic data. |
| Correctness and determinism | `PARTIAL` | Current coverage, type checks, offline tests, E2E and Linux desktop smoke passed. Fresh install and upgrade behavior across supported release paths still needs direct evidence. |
| Architecture and maintainability | `PASS` | Remote CodeScene delta passed all three gates; local review covered the changed production files. |
| UX, accessibility and platform behavior | `PARTIAL` | The merged mobile fixes and route tests passed. The broader all-route accessibility and visual sweep remains open; HTTPS Pages-to-Ollama behavior has not had an owner-run real-browser check. The chat header names the configured provider and mode, not per-response execution after an eligible hybrid fallback; README documents this limit. |
| Performance and stability | `PASS` | Main CI passed bundle and Lighthouse gates; measured bundle sizes remain within budget. |
| Documentation and traceability | `PARTIAL` | README, canonical facts and Unreleased entries are prepared but not merged. A dated version section, release notes, and synchronized manifests belong in a separate qualified release-preparation PR. |
| CI/CD and desktop distribution | `PARTIAL` | Main CI/CD, Pages deploy, GHCR push and Linux Tauri smoke passed. The multi-platform tag workflow has not yet been rehearsed on a versioned candidate SHA. Existing releases are unsigned and there is no automatic updater; release notes must state this clearly unless the supported distribution contract changes. |

## Required before release preparation

1. Qualify and merge the documentation consolidation PR; keep the version at `2.1.0-rc.2` until that merge is complete.
2. Recheck the production dependency audit against the final versioned candidate and review any new reachable advisories; the current main lockfile audit is clean for production dependencies.
3. Perform the supported synthetic-data install/upgrade and migration checks, documenting platform coverage and limits.
4. Create a separate signed release-preparation PR using the repository's version synchronization process. Select stable `2.1.0` only if all release gates pass; otherwise choose a valid next prerelease after checking tag ordering and updater/release-channel semantics.
5. Run the existing multi-platform Tauri workflow on the exact versioned main SHA. Inspect every platform job and draft asset before creating a signed tag or publishing. Verify checksums, SPDX SBOMs, provenance subjects, package metadata and public asset URLs.
6. Preserve the existing `v2.0.2` release and all historical tags. Do not replace or relabel immutable releases. Clearly disclose the current absence of desktop code signing and automatic updates.
7. Carry the documented chat fallback provenance limit into release notes and assess it against the release's user-facing transparency criteria; do not claim the chat header identifies the engine of each response.

The main workflow and live deployment are healthy, but these remaining gates are release evidence, not reasons to bypass qualification. No tag or public release has been created.

---

## Historical assessment — initial baseline, superseded 2026-12-03

The following assessment is retained as historical evidence. Its baseline and pending-PR statements are no longer current.

---

## Historical assessment details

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
