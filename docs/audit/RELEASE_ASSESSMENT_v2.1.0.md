# `v2.1.0` Release Readiness Assessment — Pre-tag Status

**Decision: HOLD for the remaining pre-tag gates.** Stable `2.1.0` is the selected release under the owner's
authorization. The version preparation is merged; the release is not yet tagged, drafted or published. No `v2.1.0`
tag or GitHub release exists at the time of writing.

This file records the gate definitions and the evidence that existed when it was last changed. It deliberately does
not name its own final commit. The exact candidate SHA, the rehearsal run, the tag signature check, the draft assets
and the publication URL are recorded in the receipts on
[#241](https://github.com/qnbs/DisinfoDesk/issues/241), [#180](https://github.com/qnbs/DisinfoDesk/issues/180) and
[#214](https://github.com/qnbs/DisinfoDesk/issues/214), and on the release page once it exists.

## Version preparation (merged)

- PR [#455](https://github.com/qnbs/DisinfoDesk/pull/455) merged as `16f3bec0fbd0e624c8f3c0cbefa58bd97a963fd9`. Its
  qualified head `b786d64a997f315c9bdc72f27f66e7a3cb0955fd` has the same tree
  (`5df5409b6e90cd5c5edb4b24056a70bb928020b2`). It aligned `package.json`, `src-tauri/Cargo.toml`, `Cargo.lock` and
  `src-tauri/tauri.conf.json` at `2.1.0`, cut the changes since `2.1.0-rc.2` into `CHANGELOG.md` and added
  `docs/releases/2.1.0.md`.
- Exact-head CI, E2E, Linux Tauri smoke, Docker smoke, visual snapshots, CodeQL, CodeScene, CodeFactor, GitGuardian and
  Socket passed on `b786d64`; all review threads were resolved.
- Main [CI/CD run 47206975177](https://github.com/qnbs/DisinfoDesk/actions/runs/47206975177) on `16f3bec` passed CI,
  E2E (release gate), Linux Tauri smoke (release gate), Docker Build & Push, Pages deploy and Pages retention. Main
  [CodeQL run 47206974179](https://github.com/qnbs/DisinfoDesk/actions/runs/47206974179) passed.
- Live Pages then reported build identity `2.1.0+16f3bec (2026-12-03)`. GHCR `ghcr.io/qnbs/disinfodesk:16f3bec` and
  `:latest` resolved to index digest
  `sha256:9904ec9ff1f5c60e4e5bc7f1a5d6080f00a0f9d2e15c39daf5a5c10149f24c0c`, with OCI revision label `16f3bec`.
  These observations prove the deployment path for the version-preparation merge; they are not evidence for the
  final candidate, which includes this file's correction.
- `pnpm audit --prod` on `16f3bec` found no known vulnerabilities. Dependabot alerts #152 and #159 remain moderate,
  development-scope `minimatch` findings.

## Release date

The `CHANGELOG.md` section is dated `2026-12-04`, the planned date of the signed tag. The tag workflow compares this
heading with the tag's creator date and warns on a difference. If the tag is not created on that date, a bounded
successor change corrects the date and the new main commit is requalified before tagging. Tags are never backdated.

## Gates

`PASS` means evidence exists for the version-preparation merge and nothing in the final correction affects it.
`PENDING` means the gate must be run or observed on the final candidate before the tag is created or the draft is
published.

| Gate | Status | Evidence and remaining work |
| --- | --- | --- |
| Scope and changelog | `PASS` | `[Unreleased]` is empty; the `2.1.0` section and release notes describe the merged changes and their limitations. |
| Security and data integrity | `PASS` | Production audit clean; CodeQL, GitGuardian and Socket passed; KeyVault, CSP and offline checks are covered by the passing CI suite. |
| Correctness and determinism | `PASS` | Coverage, both type checks, offline checks, E2E and Linux Tauri smoke passed on `16f3bec`. |
| Settings migration | `PASS` (unit) | The v6-to-v7 migration tests, including preservation of unrelated settings and the Selected Provider default, passed in CI. This is not evidence of an installed-app upgrade. |
| Installed upgrade from `2.1.0-rc.2` | `PENDING` | Synthetic-data upgrade evidence for the browser/PWA path and the desktop install-over-existing path; record any platform that cannot be exercised as a limitation. |
| Architecture and maintainability | `PASS` | CodeScene delta gates passed for every merged change. |
| UX, accessibility and platform behavior | `PASS` with limits | Route, contrast and motion tests passed. The broader all-route accessibility sweep and an owner-run HTTPS Pages-to-Ollama check remain open follow-ups, not release claims. |
| Performance and stability | `PASS` | Bundle and Lighthouse gates passed within the 1,150,000-byte JavaScript and 200-kB CSS budgets. |
| Final main CI/CD and deployed identity | `PENDING` | CI, E2E, Linux Tauri smoke, Docker Build & Push, Pages deploy and retention on the final candidate; live Pages identity and GHCR digest and revision label for that commit. |
| Multi-platform desktop rehearsal | `PENDING` | Manual `tauri.yml` run on the final candidate: Linux DEB/AppImage, Windows NSIS, macOS ARM64 and Intel DMG builds and smokes, web archive and SPDX SBOMs. |
| Signed immutable tag | `PENDING` | Annotated `v2.1.0` tag signed with the maintainer's SSH signing key on the final candidate. The `release tags` ruleset forbids update, deletion and non-fast-forward. |
| Draft assets and integrity | `PENDING` | Tag-triggered draft: complete installer matrix, SHA-256 checksums against downloaded bytes, parseable SPDX SBOMs and build provenance attestations for the repository workflow. |
| Publication | `PENDING` | Publish the verified draft as the latest stable release; verify the public page, tag target, assets, checksums and attestations. |

## Known limitations carried into the release

- Desktop packages are unsigned; there is no automatic updater. Users install updates manually.
- The chat header names the configured provider and execution mode, not the engine of each response after an eligible
  hybrid fallback. New theory analyses record their actual engine and rule or model version.
- An Ollama loopback endpoint describes the first hop only; the daemon may forward inference elsewhere.
- `v2.0.2` and `v2.1.0-rc.2` and their releases stay unchanged.

## Earlier integration evidence (historical)

Observations for the commits before the version preparation. They remain valid for those commits only.

- PR [#453](https://github.com/qnbs/DisinfoDesk/pull/453) merged after its required checks passed and its applicable review threads were resolved. Exact-head CI, E2E, Linux Tauri smoke, CodeQL, supply-chain checks and the remote CodeScene delta passed.
- Main [CI/CD run 47187480161](https://github.com/qnbs/DisinfoDesk/actions/runs/47187480161) completed successfully, including CI, E2E and Linux Tauri smoke.
- The run deployed GitHub Pages. The served application bundle reports build `7014679`, version `2.1.0-rc.2`, dated `2026-12-03`.
- The run pushed `ghcr.io/qnbs/disinfodesk:latest` and `:7014679`, with manifest digest `sha256:c29bbc4780fd07d55c5d7b78af703ec718a1a88ab5785fc88285f4b575a8ed25`.
- Local and hosted coverage passed at the corrected PR head. Local coverage was 95.93% lines, 94.09% statements, 94.69% functions and 84.89% branches. The measured bundle was 999,355 JavaScript bytes and 184.92 kB CSS, within the current 1,150,000-byte and 200-kB budgets.
- PR [#454](https://github.com/qnbs/DisinfoDesk/pull/454) merged the README, canonical facts, release assessment and documentation consolidation as `77e2289e2e9ba1a02b1a8923725c72923214fcb9`.
- Main [CI/CD run 47194493378](https://github.com/qnbs/DisinfoDesk/actions/runs/47194493378) passed its CI, E2E, Tauri smoke, Pages and GHCR jobs. The live Pages JavaScript bundle contains build `77e2289`; the deployed application still reports `2.1.0-rc.2`.
- That run pushed `ghcr.io/qnbs/disinfodesk:latest` and `:77e2289`, with manifest digest `sha256:fbe92c994b8c81807e4d46237696a86146c0af13b978999a7d94e99e7a1a583c`. In the current workflow `latest` follows successful `main` builds; the tag workflow creates GitHub desktop-release drafts and does not publish a second container image.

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
