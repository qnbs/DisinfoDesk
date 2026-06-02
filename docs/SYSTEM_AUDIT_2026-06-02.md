# DisinfoDesk — System Audit 2026-06-02

**Version:** 2.0.2  
**Scope:** `apps/web/`, `src-tauri/`, CI/CD, documentation  
<<<<<<< HEAD
**Last updated:** 2026-06-02 (post #70 phase-2 service tests + E2E verified)

## Executive Summary

**Score: 9.5 / 10** (up from 9.3 post-coverage CI fix)

The repo is production-ready for the PWA path: strict lint/typecheck gates, multi-provider AI with guardrails, full i18next migration, and layered test coverage (~81% unit-scoped, per-directory thresholds enforced). E2E suite (40 specs) and coverage CI both green.
=======
**Last updated:** 2026-06-02 (post #71 docker CI fix + housekeeping)

## Executive Summary

**Score: 9.4 / 10** (up from 9.3 post-coverage CI fix)

The repo is production-ready for the PWA path: strict lint/typecheck gates, multi-provider AI with guardrails, full i18next migration, and layered test coverage (~75% unit-scoped). Docker push on `main` now serves the CI-built bundle via nginx (no duplicate Vite/rolldown build in Alpine).
>>>>>>> 124fb48 (fix(docker): serve CI dist artifact via nginx (no Alpine Vite rebuild))

## Completed (merged #52–#62)

| Area | Change |
|------|--------|
| i18next | Full JSON namespace migration (#58–#60), `theoryCatalog`, per-ns init, OmniSearch/Dashboard (#59) |
| Chrome Built-in AI | `chromeBuiltInService.ts`, Settings, provider `chrome` |
| Local fallback | Transformers.js via `localFallbackService` + `packages/ai-core`, provider `local` |
| Chat / orchestration | `chatRoutingService`, `chatFinalize`, `aiOrchestrationService` (all providers) |
| File splits | `services/db/`, `components/ui/common/`, `components/settings/` |
| Quality gates | ESLint `--max-warnings 0`, blocking typecheck, blocking mobile LHCI |
| E2E | Playwright + `@axe-core/playwright` (`e2e/a11y.spec.ts`), shared `e2e/onboarding.ts` |
| Coverage (#61–#62) | utils ~96%, i18n ~100%, slices ~96%, aiGuard/validation/compression tests; global gate 55% |
| Coverage phase 4 | aiCostService ~96%, aiProviderService ~60%, cryptoGuard ~75%, localFallback status API; global ~62% |
| Coverage CI fix (#69) | Scoped exclusions for integration layers; appListeners + databaseService tests; global ~75%; middleware 100% lines |
| Coverage phase 5 (#70) | databaseServiceCore ~70%, localFallback ~93%, pdfExport ~98%; global ~81%; 40 E2E specs green |
| appListeners fix | Entity-adapter lookup for favorite audit logs (was broken flat-key access) |
| Docker CI (#71) | nginx-only image + CI `dist` artifact; fixes rolldown `@binding-linux-x64-musl` failure on Alpine |
| Dependabot housekeeping (#72) | Stale remote branches pruned (0 left); safe patch/minor bump; ignore TS major + rolldown bindings |
| P2 UX persist | `activeFileId` + `settings.activeTab` whitelisted; LocalFallbackPanel download progress |
| Docs (this pass) | README/AGENTS/CLAUDE/copilot/INDEX aligned to `apps/web/` + i18n + 6 providers |

## Open Backlog (prioritized)

### P1 — Quality & coverage

| Item | Notes |
|------|--------|
| **Global coverage 85%+** | Current ~81% (unit-scoped); components excluded by design |
| **Service gaps** | `databaseService` TTL/export paths (partial), deeper `aiOrchestrationService` |
| **`predeploy` gate** | ~~Add `test:ci`~~ ✅ lint + typecheck + **test:coverage** + build + **lighthouse:ci** |

### P2 — UX & state

| Item | Notes |
|------|--------|
| **Persist `ui.activeFileId`** | ~~Not in whitelist~~ ✅ `ui_state` v2 |
| **Persist `settings.activeTab`** | ~~Not in whitelist~~ ✅ `root_settings` v3 |
| **Transformers download UX** | ~~`setLoadProgress` not wired~~ ✅ `LocalFallbackPanel` in Settings |
| **Privacy policy versioning** | ~~No re-consent~~ ✅ `PRIVACY_POLICY_VERSION` + `acceptedPrivacyVersion` |

### P3 — Infra & hygiene

| Item | Notes |
|------|--------|
| **Lighthouse blocking** | ~~CI uses `continue-on-error`~~ ✅ blocking gate; mobile profile via `formFactor` |
| **Docker push on main** | ~~Alpine in-image Vite build (rolldown musl)~~ ✅ nginx serves CI artifact |
| **Vite 8 rolldown polish** | Optional `rolldownOptions` / `codeSplitting` |
| **Dependabot triage** | ~~Close superseded open PRs; 15+ remote dependabot branches~~ ✅ branches pruned; ignores for TS major/rolldown; `pnpm run deps:outdated` |
| **Tauri CI smoke** | Desktop build only on tags — optional PR smoke job |
| **`coverage.all: true`** | Stabilize global metrics across mock boundaries |
| **TypeScript strict extras** | `noUnusedLocals` / `noUnusedParameters` still off |

### Done / de-prioritize

- CSP without `unsafe-inline` ✓
- ConsentGuard + onboarding ✓
- Satire persist partition ✓
- E2E AI mocking ✓
- i18n parity test ✓

## Content inventory (source of truth)

See `docs/CONTENT_AUDIT.md` (auto-generated):

| Asset | Count |
|-------|-------|
| Theories | 76 (5 active categories) |
| Authors | 70 |
| Media refs | 20+ |

Do not claim "150+ theories" in marketing copy until dataset grows.

## Verification

```bash
pnpm install --frozen-lockfile
pnpm run typecheck && pnpm run lint && pnpm run test:coverage && pnpm run build
pnpm run docker:build   # optional: nginx image from local dist
pnpm exec playwright install chromium
pnpm run test:e2e
```

## Documentation map

Central index: [`docs/INDEX.md`](./INDEX.md) · i18n: [`I18N_MIGRATION.md`](./I18N_MIGRATION.md) · Agents: [`AGENTS.md`](../AGENTS.md), [`CLAUDE.md`](../CLAUDE.md)
