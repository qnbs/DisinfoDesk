# DisinfoDesk — System Audit 2026-06-02

**Version:** 2.0.2  
**Scope:** `apps/web/`, `src-tauri/`, CI/CD, docs claims  
**Delta:** Implements sprint from Plan Mode audit (Chrome Built-in AI, CSP/Ollama, Tauri, P1 partial)

## Executive Summary

**Score: 8.4 / 10** (up from 7.8 plan baseline)

Sprint delivered: **Chrome Built-in AI** (Prompt API), **multi-provider chat routing**, hardened **CSP** (no `unsafe-inline`, Ollama localhost), **Tauri dist path fix**, local PWA screenshots, **lint 0 warnings**, **mobile Lighthouse** profile, **es2020** build target.

## Completed in this sprint

| Area | Change |
|------|--------|
| Chrome Built-in AI | `chromeBuiltInService.ts`, Settings panel, `chatRoutingService`, provider type `chrome` |
| Chat routing | DebunkChat uses `settings.aiProvider` (all providers) |
| CSP | `config/csp.ts`, Ollama loopback, removed `unsafe-inline` |
| Tauri | `frontendDist` → `apps/web/dist`, CSP aligned |
| PWA | Local manifest screenshots (no Unsplash) |
| Quality | `max-warnings 0`, mobile LHCI, chunk limit 250, model SSoT `config/aiModels.ts` |
| Docs | README TS 5.8 badge, SECURITY.md pointer |

## Remaining (P2+)

- Theory analysis / satire / images still Gemini-centric in `aiApi.ts` — route by provider in v2.1
- Component test coverage & axe-core E2E
- i18next migration from `translations.ts`
- File splits (>700 lines: Settings, Common, dbService)
- Coverage thresholds 85%+

## Verification

```bash
pnpm install --frozen-lockfile
pnpm run typecheck && pnpm run lint && pnpm run test:ci && pnpm run build
```
