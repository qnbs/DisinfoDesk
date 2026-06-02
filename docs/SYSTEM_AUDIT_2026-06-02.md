# DisinfoDesk — System Audit 2026-06-02

**Version:** 2.0.2  
**Scope:** `apps/web/`, `src-tauri/`, CI/CD, documentation  
**Last updated:** 2026-06-02 (post #62 docs + coverage pass)

## Executive Summary

**Score: 9.1 / 10** (up from 8.9 post-i18n, 8.7 pre-migration)

The repo is production-ready for the PWA path: strict lint/typecheck gates, multi-provider AI with guardrails, full i18next migration, and layered test coverage (~60% imported scope, per-directory thresholds enforced). Remaining work is aspirational hardening (85%+ global coverage, component tests, UX persistence polish) — not blockers.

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
| P2 UX persist | `activeFileId` + `settings.activeTab` whitelisted; LocalFallbackPanel download progress |
| Docs (this pass) | README/AGENTS/CLAUDE/copilot/INDEX aligned to `apps/web/` + i18n + 6 providers |

## Open Backlog (prioritized)

### P1 — Quality & coverage

| Item | Notes |
|------|--------|
| **Global coverage 85%+** | Current ~60% (import-scoped); components excluded by design — needs component/integration tests |
| **Service gaps** | `databaseService*`, `pdfExportService`, deeper `localFallbackService` / `geminiService` |
| **`predeploy` without tests** | ~~Add `test:ci` to predeploy~~ ✅ Done — `predeploy` runs lint + typecheck + test:ci + build |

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
| **Vite 8 rolldown polish** | Optional `rolldownOptions` / `codeSplitting` |
| **Dependabot triage** | Close superseded open PRs; 15+ remote dependabot branches |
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
pnpm exec playwright install chromium
pnpm run test:e2e
```

## Documentation map

Central index: [`docs/INDEX.md`](./INDEX.md) · i18n: [`I18N_MIGRATION.md`](./I18N_MIGRATION.md) · Agents: [`AGENTS.md`](../AGENTS.md), [`CLAUDE.md`](../CLAUDE.md)
