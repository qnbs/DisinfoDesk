# DisinfoDesk — System Audit 2026-06-02

**Version:** 2.0.2  
**Scope:** `apps/web/`, `src-tauri/`, CI/CD, documentation  
**Last updated:** 2026-06-02 (post #77 TypeScript 6 + Rolldown codeSplitting)

## Executive Summary

**Score: 9.8 / 10** (up from 9.6 post-coverage 85% gate)

The repo is production-ready for the PWA path: **TypeScript 6.0**, Vite **8/Rolldown** native `codeSplitting`, strict unused checks, multi-provider AI with guardrails, ~93% unit-scoped coverage (85% gate), Tauri smoke on PR, nginx Docker on main.

## Completed (merged #52–#77)

| Area | Change |
|------|--------|
| i18next | Full JSON namespace migration (#58–#60), `theoryCatalog`, per-ns init, OmniSearch/Dashboard (#59) |
| Chrome Built-in AI | `chromeBuiltInService.ts`, Settings, provider `chrome` |
| Local fallback | Transformers.js via `localFallbackService` + `packages/ai-core`, provider `local` |
| Chat / orchestration | `chatRoutingService`, `chatFinalize`, `aiOrchestrationService` (all providers) |
| File splits | `services/db/`, `components/ui/common/`, `components/settings/` |
| Quality gates | ESLint `--max-warnings 0`, blocking typecheck, blocking mobile LHCI |
| E2E | Playwright + `@axe-core/playwright` (`e2e/a11y.spec.ts`), shared `e2e/onboarding.ts` |
| Coverage (#61–#75) | Global gate **85%**; service tests for aiOrchestration/aiProvider/databaseService; ~93% lines scoped |
| Docker CI (#71) | nginx-only image + CI `dist` artifact; fixes rolldown musl failure on Alpine |
| Dependabot (#72) | Stale branches pruned; rolldown binding ignores |
| Backlog hardening (#76) | databaseServiceCore stream/batch tests; Tauri smoke CI; `noUnusedLocals`/`noUnusedParameters` |
| TypeScript 6 (#77) | TS 6.0.3; deprecated `baseUrl` removed; Dependabot TS major unblocked |
| Rolldown polish (#77) | `build.rolldownOptions.output.codeSplitting` replaces deprecated `manualChunks` |
| P2 UX persist | `activeFileId` + `settings.activeTab` whitelisted; LocalFallbackPanel download progress |
| Docs | README/AGENTS/CLAUDE/copilot/INDEX aligned to `apps/web/` + i18n + 6 providers |

## Open Backlog (prioritized)

### P1 — Quality & coverage

| Item | Notes |
|------|-------|
| ~~**Global coverage 85%+**~~ | ✅ ~93% lines (unit-scoped) |
| ~~**Service gaps (databaseServiceCore)**~~ | ✅ stream/batch/query paths covered |
| **`predeploy` gate** | ✅ lint + typecheck + test:coverage + build + lighthouse:ci |

### P2 — UX & state

All P2 items complete (persist fields, Transformers UX, privacy versioning).

### P3 — Infra & hygiene

| Item | Notes |
|------|-------|
| **`coverage.all: true`** | Deferred — scoped exclusions sufficient at ~93% |
| **TypeScript 7 preview** | Watch Go-native compiler; TS 6 is TS7 migration bridge |
| **Full Bundle Mode (Vite/Rolldown)** | Opt-in dev bundling — experimental upstream |

### Done / de-prioritize

- CSP without `unsafe-inline` ✓
- ConsentGuard + onboarding ✓
- Satire persist partition ✓
- E2E AI mocking ✓
- i18n parity test ✓
- Lighthouse blocking ✓
- Docker push on main ✓
- Tauri CI smoke ✓
- TypeScript strict extras ✓
- Vite 8 rolldown polish ✓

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
