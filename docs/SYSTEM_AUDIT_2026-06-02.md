# DisinfoDesk — System Audit 2026-06-02

**Version:** 2.0.2  
**Scope:** `apps/web/`, `src-tauri/`, CI/CD, docs claims  
**Last updated:** 2026-06-02 (P2 continuation)

## Executive Summary

**Score: 8.9 / 10** (up from 8.7 post-i18n merge)

Housekeeping merged **#52–#59**: Chrome Built-in AI, multi-provider chat, provider-routed theory/satire, **full i18next migration** (#58–#59), architecture helpers (theoryCatalog + per-ns i18n).

## Completed (sprint + housekeeping)

| Area | Change |
|------|--------|
| Chrome Built-in AI | `chromeBuiltInService.ts`, Settings panel, provider `chrome` |
| Chat routing | DebunkChat + `chatRoutingService` / `chatFinalize` |
| Theory / satire / editor | `aiOrchestrationService` — analyze, satire, enhance by provider; images Gemini-only |
| CSP / Tauri | Ollama loopback, no `unsafe-inline`, `frontendDist` → `apps/web/dist` |
| Dependencies | Vite 8, react-router-dom 7, @google/genai 2.x, lucide 1.x (#54) |
| Quality | lint `max-warnings 0`, mobile LHCI, `AGENTS.md` |
| P2 (this pass) | `@axe-core/playwright` E2E (`e2e/a11y.spec.ts`), orchestration unit tests, shared `e2e/onboarding.ts` |

## Remaining (P2+ backlog)

| Item | Notes |
|------|--------|
| i18next locales | **Done** — JSON namespaces, `theoryCatalog`, per-ns i18n init; see `docs/I18N_MIGRATION.md` |
| Coverage | **Phase 2 done** (#61 + phase 3) — aiGuard/validation/compression tests; global ~60%; target 85%+ |
| Vite 8 polish | Optional `rolldownOptions` / `codeSplitting` in `vite.config.ts` |
| Dependabot hygiene | Close superseded PRs #39, #46, #47, #49 manually if still open |

## Completed (file splits + i18n scaffold)

| Module | Split |
|--------|--------|
| `dbService` | `services/db/` (crypto, compression, core + extended service) |
| `Common.tsx` | `components/ui/common/` (layout, primitives, feedback, interactive) |
| `Settings.tsx` | `components/settings/` + `sections/*` (max ~532 lines/file) |
| i18n | `i18n/init.ts` + per-namespace registration + `theoryCatalog.ts` |

## Verification

```bash
pnpm install --frozen-lockfile
pnpm run typecheck && pnpm run lint && pnpm run test:ci && pnpm run build
pnpm exec playwright install chromium
pnpm run test:e2e
```
