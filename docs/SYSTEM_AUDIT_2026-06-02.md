# DisinfoDesk — System Audit 2026-06-02

**Version:** 2.0.2  
**Scope:** `apps/web/`, `src-tauri/`, CI/CD, documentation  
**Last updated:** 2026-06-02 (post #81 CI correction loop)

## Executive Summary

**Score: 9.8 / 10** (up from 9.7 post-TS6/Rolldown + CodeQL hygiene)

The repo is production-ready for the PWA path: TypeScript 6, Vite 8 Rolldown `codeSplitting`, strict lint/typecheck gates (`noUnusedLocals`/`noUnusedParameters`), multi-provider AI with guardrails, full i18next migration, and layered test coverage (~93% unit-scoped lines, global gate **85%**). Docker push on `main` serves the CI-built bundle via nginx; Tauri Rust smoke runs on every PR; CodeQL alerts #105–#108 resolved.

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
| Coverage (#61–#62) | utils ~96%, i18n ~100%, slices ~96%, aiGuard/validation/compression tests; global gate 55% |
| Coverage phase 4 | aiCostService ~96%, aiProviderService ~60%, cryptoGuard ~75%, localFallback status API; global ~62% |
| Coverage CI fix (#69) | Scoped exclusions for integration layers; appListeners + databaseService tests; global ~75%; middleware 100% lines |
| Coverage phase 5 (#70) | databaseServiceCore ~70%, localFallback ~93%, pdfExport ~98%; global ~81%; 40 E2E specs green |
| appListeners fix | Entity-adapter lookup for favorite audit logs (was broken flat-key access) |
| Docker CI (#71) | nginx-only image + CI `dist` artifact; fixes rolldown `@binding-linux-x64-musl` failure on Alpine |
| Dependabot housekeeping (#72) | Stale remote branches pruned (0 left); safe patch/minor bump; `@rolldown/binding-*` ignore retained |
| Coverage 85% gate (#75) | Global threshold 85% lines/statements; aiOrchestration/aiProvider/databaseService tests; 437 unit tests |
| Backlog hardening (#76) | databaseServiceCore stream/batch tests; Tauri smoke CI; TS `noUnusedLocals`/`noUnusedParameters`; ~93% lines |
| CodeQL hygiene (#78) | Alerts #105–#108: legacy `coverage/` removed from git; Markdown table escaping in `audit-content.mjs`; unused import in `extract-locales.mjs`; CodeQL `paths-ignore` for coverage caches |
| TypeScript 6 + Rolldown (#77) | TS `~6.0.3`; `baseUrl` removed; `rolldownOptions.output.codeSplitting` replaces deprecated `manualChunks`; Dependabot TS-major ignore lifted |
| Coverage include scope (#80) | Vitest 4 `coverage.include` (replaces removed `coverage.all`); CSP + `useDomainTranslation` tests; workers excluded (E2E) |
| CI correction loop (#81) | `ci:local`/`ci:predeploy`; composite `setup-node-pnpm`; `docs/CI.md` + rule `810`; E2E artifact path fix; OODA in `instructions.md` §13 |
| P2 UX persist | `activeFileId` + `settings.activeTab` whitelisted; LocalFallbackPanel download progress |
| Docs | README/AGENTS/CLAUDE/copilot/INDEX aligned to `apps/web/` + i18n + 6 providers |

## Open Backlog (prioritized)

### P1 — Quality & coverage

| Item | Notes |
|------|-------|
| ~~**Global coverage 85%+**~~ | ✅ ~93% lines (unit-scoped); components excluded by design |
| ~~**Service gaps (databaseServiceCore)**~~ | ✅ streamAll, batch flush, query offset, broadcast sync |
| **`predeploy` gate** | ~~Add `test:ci`~~ ✅ lint + typecheck + **test:coverage** + build + **lighthouse:ci** |

### P2 — UX & state

All P2 items complete (persist fields, Transformers UX, privacy versioning).

### P3 — Infra & hygiene

| Item | Notes |
|------|--------|
| ~~**Lighthouse blocking**~~ | ✅ blocking gate; mobile profile via `formFactor` |
| ~~**Docker push on main**~~ | ✅ nginx serves CI artifact |
| ~~**Vite 8 rolldown polish**~~ | ✅ `rolldownOptions.output.codeSplitting` + `resolveVendorChunkName()` (#77) |
| ~~**Dependabot triage**~~ | ✅ branches pruned; TS-major ignore lifted post-#77; `@rolldown/binding-*` still ignored |
| ~~**Tauri CI smoke**~~ | ✅ `tauri-smoke.yml` — Linux `cargo check` + `cargo test` on PR/main |
| ~~**`coverage.all: true`**~~ | ✅ Vitest 4 `coverage.include` for services/store/utils/i18n/config; regression tests for `csp.ts` + `useDomainTranslation` |
| ~~**TypeScript strict extras**~~ | ✅ `noUnusedLocals` + `noUnusedParameters` enabled (7 dead-code fixes) |
| ~~**CodeQL open alerts (#105–#108)**~~ | ✅ legacy root `coverage/` de-tracked; script escaping + dead-code cleanup |
| ~~**TypeScript 6 migration**~~ | ✅ `~6.0.3`; `paths` alias without deprecated `baseUrl` |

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
- CodeQL hygiene ✓
- TypeScript 6 + Rolldown codeSplitting ✓
- Coverage include scope (Vitest 4) ✓
- CI correction loop (OODA, `docs/CI.md`) ✓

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
