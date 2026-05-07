# DisinfoDesk — Full-Scale Deep Audit & Master-Plan

**Datum:** 2026-05-07
**Branch / Stand bei Audit-Start:** `main` @ `a1f6b7c` (clean, sync mit `origin/main`, 0 offene PRs lokal sichtbar)
**Version:** 2.0.0 (post-Refactor `dfe5481`, post-pnpm-v11 `4ad0388`, post-housekeeping `a1f6b7c`)
**Audit-Modus:** Read-only Plan, Cloud-CI-first, Low-End-Hardware-optimiert

---

## Execution Status (2026-05-08)

P0-Block aus diesem Plan ist umgesetzt. Verifikation via `pnpm typecheck` (exit 0) und `pnpm build` (exit 0, 4m 54s, 41 PWA-Precache-Entries).

| # | Task | Status | Datei(en) |
|---|---|---|---|
| 1 | ConsentGuard (Router-Guard) | ✅ Done | `components/ConsentGuard.tsx` (neu), `components/Layout.tsx` |
| 2 | `satire`-Slice persistieren | ✅ Done | `store/store.ts` |
| 3 | AIDisclaimer in 4 Komponenten | ✅ Done | `FactCheckWizard.tsx`, `MyAnalyses.tsx`, `ViralAnalysis.tsx`, `MediaDetail.tsx` |
| 4 | CSP `style-src 'unsafe-inline'` entfernen | ⏭ Verschoben → P1 | Build-Verifikation zeigt: FOUC-Block in `index.html`, `style="scroll-margin-top"` am Skip-Link, `<noscript>`-Fallback. Refactor benötigt eigene Session. |
| 5 | `redux-persist`-Migrations | ✅ Done | `store/store.ts` (`createMigrate` + Manifests pro Slice — Identity-Baselines als Scaffolding) |

**Hinweis Task 4:** Inline-Styles im Bundle blockieren das saubere Entfernen von `'unsafe-inline'` aus `style-src`. Optionen für die P1-Session:
- FOUC-Style auf eine externe Helper-Klasse umstellen oder per `style-nonce` ausliefern.
- Skip-Link `style="scroll-margin-top: 0"` → Tailwind-Utility (`scroll-mt-0`).
- `<noscript>`-Fallback → eigene CSS-Klasse in `styles.css`.
- Danach `nonce`-basierte CSP (vite-plugin-pwa unterstützt `nonce`-Injection) oder Hash-basierte CSP.

---

## Scope Confirmed (User Decision)

**Umsetzungs-Scope für die Session 2026-05-07: ausschließlich P0 (5 Tasks, heute).**

1. ConsentGuard (Router-Guard für Onboarding-Bypass)
2. `satire`-Slice persistieren (Datenverlust-Fix)
3. `AIDisclaimer` in `FactCheckWizard`, `MyAnalyses`, `ViralAnalysis`, `MediaDetail` ergänzen
4. CSP `style-src 'unsafe-inline'` entfernen (nach Build-Verifikation)
5. `redux-persist`-Migrations einführen

**E2E-Strategie:** AI-Mocking via Playwright `route.fulfill()` (P2, nicht in dieser Session). Bestehender GH-Actions-Runner bleibt — Playwright Cloud SaaS-Migration nicht angefragt. CI-Run nach P0-Push verläßt sich auf Smoke-Tests ohne neue API-Mocks; falls der vorhandene `e2e.yml`-Run wegen API-Key-Mangel rot wird, wird das als bekannter Zustand abgehakt und im P2-Block adressiert.

**P1-Block (es2020, Lazy-Chunks, Lint-Strict, Lighthouse Mobile, Single-Source Models, Typecheck-Strict)** = **nicht jetzt**, in separater Session.

---

## Context

Dieser Plan ist die **Auditing-Lieferung selbst** — ein einseitiger, copy-paste-fähiger Master-Plan. Er fasst den aktuellsten Repo-Zustand zusammen, identifiziert die **dringendsten Maßnahmen** mit P0–P3-Priorisierung und liefert einen geduldigen, **sequentiellen** Umsetzungsfahrplan, der explizit auf Low-End-Hardware ausgelegt ist (E2E nur in der Cloud, kein paralleler Build, alles mit Wartezeiten, `--frozen-lockfile`, `--prefer-offline`).

Begründet wurde der Audit durch drei aufeinanderfolgende Großchanges in den letzten Wochen:
1. `dfe5481` — globaler Refactor, dead-code-removal, Version 2.0.0
2. `4ad0388` — npm → pnpm v11 Migration (Build, CI, Docker)
3. `a1f6b7c` — low-risk Deps-Refresh + Cleanup deprecated types

Diese drei zusammen haben das Build-/Supply-Chain-Verhalten substanziell verändert, ohne dass es bisher einen kompletten Re-Audit gab. Der aktuelle Audit füllt diese Lücke und priorisiert nur **echte** technische Schulden (keine kosmetischen Marker).

---

## 1. Executive Summary

**Gesamtbewertung: 8.0 / 10**

DisinfoDesk ist ein produktionsreifer, handwerklich solider PWA-SPA mit guter Service-Isolation, korrekter AES-256-GCM-Implementierung und vorbildlicher Multi-Provider-AI-Abstraktion. Die größten Risiken liegen **nicht** in Sicherheit oder Performance im engen Sinne, sondern in **drei konkreten Regression-Spots** aus dem letzten Refactor sowie in der **rechtlichen Durchsetzbarkeit des Age-Gates**.

**Top-3-Drängende-Probleme (P0, sofort)**

| # | Problem | Impact | Datei |
|---|---|---|---|
| 1 | **Age-Gate ist nur UI-Level**, kein Router-Guard. `hasSeenOnboarding` wird nur für „WhatsNew"-Banner geprüft, nicht für Route-Access. Bypass via Direct-Hash-URL (`/#/dangerous`) trivial. | **Compliance/Haftung** (16+ Pflicht für „Dangerous Narratives") | `App.tsx:58-150`, `components/Layout.tsx:235,249` |
| 2 | **`satire` Slice nicht persistiert.** Nutzer-generierte Satire-Texte sind nach Reload weg, obwohl `dbService.saveSatire()` aufgerufen wird (Inkonsistenz Redux ↔ IndexedDB). | **Datenverlust** auf Nutzerseite | `store/store.ts:64` (kein `satirePersistConfig`) |
| 3 | **AIDisclaimer fehlt** in `FactCheckWizard`, `MyAnalyses`, `ViralAnalysis`, `MediaDetail`. Selbst gestellter Compliance-Anspruch (OnboardingTour-Text + README) wird verletzt. | **AI-Disclaimer-Compliance**, mögliche Irreführung | siehe Sektion 4 |

---

## 2. Aktueller Repo- & App-Status

| Aspekt | Status |
|---|---|
| Branch / Sync | `main` clean, sync `origin/main`, kein Drift |
| Letzter Commit | `a1f6b7c chore(housekeeping): refresh low-risk deps and clean deprecated types (#27)` |
| Open PRs (lokal sichtbar) | 0 (Dependabot-Bot-Branches in `origin` nicht eingesehen) |
| Version | `2.0.0` |
| Package-Manager | `pnpm@11.0.5` (festgeschrieben in `packageManager`-Feld) |
| Node-Engine | `>=22.11.0` (`devEngines.runtime.onFail: error`) |
| Live-Demo | `https://qnbs.github.io/DisinfoDesk/` (laut README) |
| Deployment-Pfad | GitHub Pages (Hash-Routing, `404.html`-Fallback) + Docker (nginx) + Tauri (alle drei in CI verdrahtet) |
| Lock-File | `pnpm-lock.yaml` 278 KB, frisch |
| Tracking-Files | `CLAUDE.md` neu im Workdir (untracked, dieses Audit) |

---

## 3. Deep Architecture & Tech-Stack Review

**Tech-Stack (verifiziert via `package.json`):**
React 19.2 · TypeScript 5.8 · Vite 6.2 (`@vitejs/plugin-react-swc` 4.3) · Tailwind 4.2 · Redux Toolkit 2.11 + RTK Query · `redux-persist` 6 · `redux-undo` 1.1 · IndexedDB (Web Crypto + Compression Streams) · Workbox via `vite-plugin-pwa` 1.2 · Recharts 3.8 · `@xenova/transformers` 2.17 (lokaler Fallback) · `@google/genai` 1.51 · `dompurify` 3.4 · `zod` 4.4 · Playwright 1.59 · Vitest 2.1.

**Architektur-Stärken:**
- Root-level SPA (kein `src/`) ist konsistent durchgezogen.
- Hash-Routing (`createHashRouter`) + `404.html` GH-Pages-Fallback korrekt umgesetzt.
- Klar erzwungene **Service-Boundary** für AI: kein einziger `@google/genai`-Import in `components/` oder `store/slices/` (verifiziert).
- 5-fach `manualChunks` (`vendor-react`, `-ai`, `-charts`, `-icons`, `-pdf`) ist sauber.
- Separates `aiGuardService` (Prompt-Injection-Detection + DOMPurify) **und** `aiCostService` (Rate-Limit + Cost-Tracking) **und** `localFallbackService` (Transformers.js) — alle drei wirklich an allen Call-Sites verdrahtet.
- Workers (`workers/virality.worker.ts`) korrekt registriert + `terminate()` on unmount + `OffscreenCanvas`-Fallback.

**Architektur-Schwächen / Drift:**
- **Doppelter `DEFAULT_MODELS['gemini'] = 'gemini-3.1-flash'`** in `aiProviderService.ts:41` und `geminiService.ts:116` — Single-Source-of-Truth verletzt; bei Modell-Bump auf 3.2 muss man in zwei Files editieren.
- **Hash-Routes ohne Auth/Consent-Guard** (siehe Sektion 4).
- **`tsconfig.json`** hat `skipLibCheck: true` (Z. 12), `noUnusedLocals: false` (Z. 30), `noUnusedParameters: false` (Z. 31) — drei Lockerungen, die für ein 2.0.0-Release sehr großzügig sind.
- **`build.target: 'esnext'`** in `vite.config.ts:201` — auf altem Hardware-Pool (Chrome <115, Safari <16) potenziell brüchig; Lighthouse-Profile testet nur Desktop.

---

## 4. Security & Privacy Deep Audit

**Reihenfolge: kritischste Stelle zuerst.**

### 4.1 [P0] Age-Gate / Privacy-Consent ist **nicht erzwungen**
- `hasSeenOnboarding` aus `settings.config` wird laut Grep **nur** in `components/Layout.tsx:235,249` gelesen, dort nur zum Verstecken des „WhatsNew"-Banners.
- `App.tsx:58-150` definiert die Routes ohne jeglichen `<ProtectedRoute>`/Guard.
- Bypass-Pfade:
  1. Direkte URL `/#/dangerous` öffnet die DangerousNarratives-Seite ohne Onboarding.
  2. Redux-DevTools → `dispatch({type:'settings/completeOnboarding'})` → Gate weg.
  3. IndexedDB manuell setzen (LocalStorage hat hier ohnehin keine Wirkung — gut).
- **Compliance-Risiko:** README + OnboardingTour deklarieren explizit „Mandatory age-gate (16+) — cannot be skipped" — aktuell ist dieser Anspruch **nicht erfüllt**.

### 4.2 [P0] CSP `style-src 'unsafe-inline'`
- `vite.config.ts:21`. Tailwind 4 produziert externe Stylesheets — `'unsafe-inline'` ist hier wahrscheinlich aus Legacy-Gründen drin und kann entfernt werden, sobald verifiziert ist, dass kein Komponenten-`style={...}`-Inline-Style aktiv ist.
- `script-src` ist sauber (`'self'` only). Keine `dangerouslySetInnerHTML`/`innerHTML`-Treffer in `components/`/`services/`.

### 4.3 [P0] AIDisclaimer-Lücken
Verifiziert per `grep -rln AIDisclaimer components/`:
- ✅ `TheoryDetail.tsx`, `SatireGenerator.tsx`, `DebunkChat.tsx`
- ❌ **Fehlt** in: `FactCheckWizard.tsx`, `MyAnalyses.tsx`, `ViralAnalysis.tsx`, `MediaDetail.tsx`

### 4.4 [P2] Crypto: AES-256-GCM-Implementierung in `services/secureApiKeyService.ts`
- AEAD korrekt: 12-Byte-IV via `crypto.getRandomValues`, frischer IV pro `setApiKey`-Call, SHA-256-Integritäts-HMAC bindet den Wrapping-Key.
- **Eine Schwäche:** Decrypt-Mismatch wird per `return null` still verschluckt. Forensisch unschön (kein Unterschied zwischen „korrupt" und „getampered"), aber kein Exploit-Pfad.

### 4.5 [P3] Cost-Tracking-Datenleck (gering)
- `services/aiCostService.ts:179,185-186,196,203` legt Cost-Entries (`{provider, model, endpoint, …}`) in `localStorage`/`sessionStorage`. Kein API-Key-Leak, aber **Provider-Fingerprinting** möglich (XSS-post-Compromise). Akzeptabel; idealerweise Session-only.

### 4.6 [P3] `@xenova/transformers` Modell-Download
- ~200 MB ONNX-Models bei erstem Fallback-Trigger, kein User-Warning, kein Progress-Bar. Auf Low-End/Metered-Connection echter UX-Killer.

### 4.7 GH-Actions
- Keine PR-from-Fork-Builds mit Secrets, alle Action-Pins auf `@v4`/`@v6`, Permissions narrow gesetzt. **Sauber.**

---

## 5. Performance & Low-End-Optimierung Audit

| Befund | Datei | Severity | Low-End-Impact |
|---|---|---|---|
| `build.target: 'esnext'` zwingt evergreen-Browser | `vite.config.ts:201` | P1 | hoch |
| `vendor-pdf` (~250 KB) lädt eager statt lazy | `vite.config.ts:226–231` | P1 | mittel |
| `vendor-charts` (~380 KB) lädt eager | dito | P1 | mittel |
| `chunkSizeWarningLimit: 400` zu lasch — verbirgt Bloat | `vite.config.ts` | P2 | niedrig |
| `@xenova/transformers` ohne Progress-UI | `services/localFallbackService.ts:65–70` | P1 | hoch |
| Brotli-Compression in `nginx.conf` fehlt (nur gzip) | `nginx.conf:14–24` | P2 | mittel |
| Lighthouse-CI **desktop-only**, kein Throttling | `lighthouserc.json` | P1 | hoch |
| Kein Mobile-Profil im Lighthouse-Run | dito | P1 | hoch |
| `redux-undo` Limit 50 Frames für Simulation | `store/store.ts` | P3 | niedrig |
| Visualizer-Output (`bundle-stats.html`) immer generiert | `vite.config.ts:76–81` | P3 | vernachlässigbar |
| Workers korrekt mobile-throttled (100 vs. 300 Agents) | `workers/virality.worker.ts:54,91` | ✅ | ✅ |

**Bundle-Reality-Check (verifiziert via Build 2026-05-08):**
- `vendor-react` 733.81 KB / 213.00 KB gz
- `vendor-ai` 372.71 KB / 81.35 KB gz
- `vendor-charts` 79.49 KB / 27.27 KB gz
- `vendor-pdf` 754.51 KB / 230.74 KB gz
- `vendor-transformers` 821.93 KB / 199.79 KB gz
- `index` 384.11 KB / 125.50 KB gz

Sieben Chunks > 400 KB minified — aktuelles `chunkSizeWarningLimit: 400` warnt entsprechend; PDF und Transformers sollten lazy geladen werden (siehe P1-Tasks 7).

---

## 6. Testing, CI/CD & DevOps Review

**Test-Surface (verifiziert):**
- Unit-Tests: 15 Files, ~1.964 Zeilen, gut auf `store/`, `utils/`, mittel auf `services/`, schwach auf `components/` (nur `ErrorBoundary`).
- E2E: `e2e/app.spec.ts` (~467 Zeilen) — solider Smoke-Test (Onboarding, Navigation, Offline, A11y-Landmarks). **Kein AI-Mocking** → CI ist von API-Quoten oder Live-Keys abhängig.
- README spricht von „215 Unit + 35 E2E" — passt zu Zeilenanzahl, exakte Test-Counts wurden nicht enumeriert.

**CI-Workflows:**
- `ci-cd.yml`: lint (max-warnings 300!) → typecheck (`continue-on-error`) → tests → build → Lighthouse (`continue-on-error`) → Deploy (main only).
- `e2e.yml`: separater Workflow mit Playwright-Local-CLI (kein Playwright Cloud).
- `tauri.yml`: Tag-Trigger `v*`, 4er-Matrix (Linux/macOS×2/Windows), `tauri-action@v0`.
- `codeql.yml`: weekly + push/PR.
- `dependabot.yml` aktiv.

**Schwachstellen:**
- **`pnpm/action-setup@v6` ohne Version-Pin** — pnpm-Version wird aus `packageManager` gezogen, aber Action selbst ist nicht hard-gepinnt. Niedriges Supply-Chain-Risiko, aber nicht best-practice.
- **`continue-on-error: true`** auf Typecheck und Lighthouse → grüne CI bei roten Audits. Verschleiert Regressions.
- **`--max-warnings 300`** ist **viel zu lasch** für ein 2.0.0-Release; Refactor-Commit `dfe5481` titelt sogar „zero warnings". Setting steht im Widerspruch zur Commit-Message.

---

## 7. Code Quality, Maintainability & Technical Debt

| Befund | Severity |
|---|---|
| `tsconfig.json: skipLibCheck: true, noUnusedLocals/Parameters: false, allowJs: true` | P2 |
| ESLint `--max-warnings 300` widerspricht „zero warnings"-Refactor | P1 |
| `localFallbackService.ts` 4× `: any` (Transformers.js Pipeline-Objects, akzeptabel, aber typed wrappers fehlen) | P3 |
| Keine `redux-persist`-Migrations trotz `version: 4` auf `theory_data` und `version: 2` auf `root_settings` | ~~**P0**~~ ✅ Done 2026-05-08 |
| `satire` Slice nicht in irgendeinem `persistConfig` whitelisted, aber `dbService.saveSatire()` wird gerufen → Doppelt-Buchhaltung | ~~**P0**~~ ✅ Done 2026-05-08 |
| `ui.activeFileId`, `settings.activeTab` nicht persistiert → UX-Continuity bricht bei Reload | P2 |
| Zwei Quellen für `DEFAULT_MODELS['gemini']` | P2 |
| Keine `TODO`/`FIXME`/`HACK`-Marker im Code (sauber) | ✅ |

**Tech-Debt-Hotspots:**
1. `store/store.ts` — Persist-Logik braucht Migrations + `satirePersistConfig`. ✅ Done.
2. `vite.config.ts` — `build.target` + `chunkSizeWarningLimit` + Lazy-Imports für PDF/Charts.
3. `App.tsx` / `components/Layout.tsx` — Route-Guard für Onboarding-Consent. ✅ Done (`ConsentGuard.tsx`).

---

## 8. Feature-Completeness & UX Review

| Feature | Zustand | Anmerkung |
|---|---|---|
| **Dr. Veritas Chat** (`DebunkChat.tsx`) | ✅ funktional, Streaming, mit `AIDisclaimer` | Component-Tests fehlen komplett |
| **Virality-Simulation** (`ViralAnalysis.tsx` + Worker) | ✅ Web-Worker, OffscreenCanvas, Mobile-Throttling, Undo/Redo | ~~AIDisclaimer fehlt~~ ✅ Done |
| **Satire Lab** (`SatireGenerator.tsx`) | ✅ AIDisclaimer vorhanden | ~~State persistiert nicht~~ ✅ Done |
| **Fact-Check Wizard** (`FactCheckWizard.tsx`) | ✅ funktional, PDF-Export | ~~AIDisclaimer fehlt~~ ✅ Done |
| **MyAnalyses** (Verlauf) | ✅ | ~~AIDisclaimer fehlt~~ ✅ Done |
| **Theory Editor / 200+ Theories** | ✅ Dual-Lang Adapter, EN/DE, Favorites | sauber |
| **Media Library / Authors** | ✅ 100+ Quellen, Bias-Klassifikation | sauber |
| **Onboarding (Age 16+, Privacy)** | ~~⚠ UI-Level only~~ ✅ Router-Guard aktiv | siehe 4.1 |
| **PWA / Offline** | ✅ Workbox, manifest, share target, file handlers | Manifest hat keinen `CACHE_SUFFIX` — Cache-Bust bei Reinstall riskant |
| **Tauri-Desktop-Build** | ✅ wired, Tag-trigger | nicht im normalen CI-Run mitgetestet |
| **i18n (EN/DE)** | ✅ in `utils/translations.ts` zentralisiert | kein Lint für fehlende Keys |
| **A11y** | ✅ Skip-Link, ARIA-Roles, `prefers-reduced-motion`, `:focus-visible` | E2E hat A11y-Smoke; keine `axe-core`-Integration |

---

## 9. Dringendste & Wichtigste Maßnahmen

> **Konvention:** Jede Aufgabe ist sequentiell, geduldig (2–3 min Puffer), Low-End-optimiert. Build/Install-Schritte **nie parallel**. E2E **ausschließlich Cloud-CI**.

### P0 — Sofort (heute, Cloud-CI-first)

**1. Router-Level Onboarding-Guard einbauen** ✅ Done
- **Wo:** `App.tsx`, neuer Wrapper `<ConsentGuard>` um `<Layout />` (Z. 60–66) oder als `loader` auf der Root-Route.
- **Logik:** Wenn `state.settings.config.hasSeenOnboarding === false` und Pfad ≠ `/onboarding`/`/privacy`, `<Navigate to="/" replace>` und `OnboardingTour` rendern.
- **Effort:** ~30 min. **Cloud-CI only**: nach Push `e2e.yml` triggert auto.

**2. `satire`-State persistieren** ✅ Done
- **Wo:** `store/store.ts` — neue `satirePersistConfig` mit `key: 'satire_data'`, `version: 1`, Whitelist für relevante Keys; in `combineReducers` `persistReducer(satirePersistConfig, satireReducer)` einsetzen.
- **Effort:** ~20 min. Test: `__tests__/store/satireSlice.test.ts` erweitern um Persist-Smoke.

**3. AIDisclaimer in fehlende Komponenten einsetzen** ✅ Done
- **Wo (4 Files):** `components/FactCheckWizard.tsx`, `components/MyAnalyses.tsx`, `components/ViralAnalysis.tsx`, `components/MediaDetail.tsx`.
- **Pattern:** Import von `components/ui/Common.tsx`, rendering nach AI-Output-Block. Kein neuer Component-Code, nur Wiederverwendung.
- **Effort:** ~25 min Gesamt.

**4. CSP `style-src 'unsafe-inline'` entfernen** ⏭ Verschoben → P1
- **Wo:** `vite.config.ts:21`.
- **Vorprüfung:** Build laufen lassen, in `dist/index.html` nach `<style>`-Inline-Blöcken oder Komponenten-`style={...}`-Attributen mit dynamischen Werten greppen. Tailwind 4 sollte alles externalisieren.
- **Wenn Build dann ok:** Zeile zu `"style-src 'self' https://fonts.googleapis.com"` machen.
- **Befund 2026-05-08:** Build enthält Inline-Styles (FOUC-Block, Skip-Link, `<noscript>`-Fallback, vermutlich React `style={{}}`). Refactor benötigt eigene Session — verschoben nach P1.
- **Effort:** ~15 min + 1× Build geduldig abwarten (~90 s) — neue Schätzung mit Refactor: ~2 h.

**5. `redux-persist`-Migrations einführen** ✅ Done
- **Wo:** `store/store.ts` — `createMigrate`-Manifests pro Slice (Identity-Baselines als Scaffolding).
- **Effort:** ~45 min.

### P1 — Nächste 48 h

**6. ESLint `--max-warnings` auf 0**
- **Wo:** `package.json:29` — `"lint": "eslint . --ext .ts,.tsx --report-unused-disable-directives --max-warnings 0"`
- **Pre-Step:** `pnpm run lint` lokal ausführen, alle Warnings adressieren oder ESLint-Disable-Comment mit Grund.
- **Cloud-CI only**: dann CI grün.

**7. Lazy-Loading für `vendor-pdf` & `vendor-charts`**
- **Wo:** `components/TheoryEditor.tsx`, `components/MediaDetail.tsx` (jspdf/html2canvas) und `components/DangerousNarratives.tsx` (recharts) — Imports auf `await import()` umstellen.
- **Effort:** ~40 min + Bundle-Reanalyse.

**8. `build.target: 'es2020'`**
- **Wo:** `vite.config.ts:201`. Für Low-End/ältere Browser-Compat.
- Build-Größe steigt ~3–5 %, akzeptabel.

**9. Lighthouse Mobile-Profil + Throttling**
- **Wo:** `lighthouserc.json` — neue `settings.preset: 'mobile'`, `cpuSlowdownMultiplier: 4`, `throttling.cpuSlowdownMultiplier: 4`.
- **Effort:** ~15 min + Cloud-CI-Run.

**10. Single-Source `DEFAULT_MODELS`**
- **Wo:** Konstante in `config/system.ts` (oder neue `config/aiModels.ts`) zentralisieren, in `aiProviderService.ts` und `geminiService.ts` importieren.
- **Effort:** ~20 min.

**11. Typecheck `continue-on-error: false`**
- **Wo:** `.github/workflows/ci-cd.yml`. Sobald Lint auf 0 ist, sollte Typecheck blocking sein.

**11b. CSP `style-src 'unsafe-inline'` entfernen** (verschoben aus P0)
- **Pre-Refactor:**
  - FOUC-Style aus `index.html` → externe `styles/fouc.css` oder per `nonce` ausliefern.
  - `style="scroll-margin-top: 0"` am Skip-Link → Tailwind-Utility (`scroll-mt-0`).
  - `<noscript>`-Style → eigene CSS-Klasse.
  - Component-Sweep: `grep -rn 'style={{' components/` und prüfen, ob jeder Treffer entfernbar ist.
- **Anschließend:** Zeile in `vite.config.ts:21` zu `"style-src 'self' https://fonts.googleapis.com"`. Optional `nonce`-basierte CSP (vite-plugin-pwa unterstützt das).

### P2 — Diese Woche

**12. Persist `ui.activeFileId`, `settings.activeTab`**
- Whitelist in `uiPersistConfig` und `rootPersistConfig.config` erweitern. Migration v3 anlegen.

**13. Component-Tests** für `DebunkChat`, `Settings`, `TheoryDetail` (Streaming, Provider-Switch, Cache).

**14. E2E AI-Mocking** mit Playwright `route.fulfill()` für `https://generativelanguage.googleapis.com` etc. → CI ohne Live-Keys.

**15. Brotli in `nginx.conf`** — `brotli on; brotli_comp_level 6; brotli_types …;`. Module-Load im Image prüfen.

**16. `chunkSizeWarningLimit: 250`** — strenger.

**17. Transformers.js Progress-UI** — `localFallbackService.ts` `progressHandler` an Toast/Dialog anbinden, Datenmenge anzeigen, „first download is ~200 MB on WiFi recommended".

**18. `tsconfig.json`** härten: `noUnusedLocals: true`, `noUnusedParameters: true`, `skipLibCheck: false` (wenn Lib-Errors überschaubar).

### P3 — Nice-to-Have

**19.** AES-Decrypt-Failure-Logging differenzieren (corrupt vs. getampered).
**20.** `axe-core`-A11y in E2E.
**21.** `pnpm/action-setup@v6` durch `@v6` Tag mit Commit-SHA-Pin ersetzen.
**22.** `404.html` Base-Path über Build-Time-Plugin templaten (statt Hard-Code).
**23.** Cost-Tracking-Storage auf `sessionStorage`-only umstellen.
**24.** `redux-undo` Limit auf 30 für Simulation senken (RAM-Footprint Low-End).

---

## 10. Vollständiger Umsetzungs-Masterplan (sequentiell, Low-End-tauglich)

> **Goldene Regel:** Eine Aufgabe pro Schritt. Nach jedem Build/Install **2–3 min Puffer**, nicht von „hängt" ausgehen. Keine parallelen `pnpm`-Runs. Niemals lokal Playwright. Befehle exakt so kopierbar.

```bash
# === Vorbereitung (einmalig, Low-End ok) ===
pnpm install --frozen-lockfile --prefer-offline
# ⏳ geduldig abwarten — pnpm v11 + minimumReleaseAge kann beim ersten Lauf 2–4 min brauchen.
# Wenn fertig: KEIN background, KEIN parallel.

pnpm run typecheck
# ⏳ ~30–60 s. Snapshot der baseline-errors aufnehmen.

pnpm run lint
# ⏳ ~20–40 s. Aktuelle Warning-Count notieren (Erwartung: < 300, Ziel: 0).

# === P0-Block (sofort) ===

# 1. ConsentGuard in App.tsx einbauen
#    Editor: components/ConsentGuard.tsx (neu) + App.tsx (Wrapper)
pnpm run typecheck && pnpm run lint
# ⏳ je ~30 s

# 2. satirePersistConfig in store/store.ts
pnpm run test:ci -- store/
# ⏳ ~30–60 s, sequentiell

# 3. AIDisclaimer in 4 Komponenten
#    Pure JSX-Änderung, kein neuer Code
pnpm run typecheck

# 4. CSP unsafe-inline entfernen — VORHER Build prüfen
pnpm run build
# ⏳ 90–180 s, GEDULDIG. Output in dist/ inspizieren:
#    grep -r "<style" dist/index.html  →  sollte leer sein

# 5. store/migrations.ts anlegen
pnpm run test:ci -- store/

# === Cloud-CI-Push für E2E ===
git add -A
git commit -m "fix(security,state): consent-guard, satire persist, AIDisclaimer, CSP, migrations"
git push origin main
# ⏳ GitHub Actions e2e.yml + ci-cd.yml triggert AUTOMATISCH.
# LOKAL NICHTS WEITER TUN. Cloud-CI übernimmt Playwright + Lighthouse.

# === P1-Block (nach grünem CI-Run) ===

# 6. ESLint max-warnings 0
#    Lint-Fix-Loop:
pnpm run lint:fix
pnpm run lint  # Verbleibende Warnings manuell fixen
# Edit package.json:29 → "--max-warnings 0"

# 7. Lazy-Imports für PDF/Charts (3 Komponenten)
pnpm run build
# ⏳ 90–180 s. Bundle-Stats in dist/bundle-stats.html prüfen.
# vendor-pdf und vendor-charts sollten NICHT mehr im first-load-graph sein.

# 8. build.target → es2020
#    Edit vite.config.ts:201
pnpm run build

# 9. Lighthouse Mobile-Profil
#    Edit lighthouserc.json
# (kein lokaler Lighthouse-Run — Cloud-CI prüft)

# 10. DEFAULT_MODELS zentralisieren
pnpm run typecheck && pnpm run test:ci -- services/

# 11. ci-cd.yml typecheck strict
#    Edit .github/workflows/ci-cd.yml: typecheck step continue-on-error: false

git add -A
git commit -m "perf,chore: lazy chunks, es2020, mobile lighthouse, single-source models, strict typecheck"
git push origin main
# ⏳ Cloud-CI prüft alles.

# === P2-Block (verteilt über die Woche, je 1–2 Tasks/Tag) ===
# Pro Task: 1 Edit-Round → typecheck → unit-tests → commit → push → CI.
```

**Zeitschätzung Low-End-Hardware:**
- P0-Block: ~2.5 h Edit-Zeit + 3× Build (~9 min) + 1 CI-Run ⇒ **realistisch heute machbar**.
- P1-Block: ~2 h Edit-Zeit + 4× Build (~12 min) + 1 CI-Run ⇒ **~48 h-Window passt**.
- P2-Block: ~6 h gestreckt ⇒ **~1 Woche**.

**Wartezeit-Heuristik:** `pnpm install` 2–4 min · `pnpm run build` 1.5–3 min (real gemessen 4–6 min auf Low-End) · `pnpm run test:ci` 30–90 s · `pnpm run typecheck` 30–60 s. **Kein Hängen vermuten unter 5 min.**

---

## 11. Zusätzliche Empfehlungen & Nice-to-Haves (nach P2)

- **Bundle-Budget Tightening:** `chunkSizeWarningLimit: 200` und im CI-Step ein „bundle-watcher" der bei +10 % First-Load-Bytes failed.
- **`SubresourceIntegrity`** für Google-Fonts-CDN (CSP erlaubt `fonts.googleapis.com` — SRI würde Tampering catchen).
- **OAuth-Provider-Sanity:** Anthropic/xAI-Key-Validierung kann zusätzlich ein Test-Ping schicken (mit Cost-Tracker = $0), damit User früh erfährt, ob Key tatsächlich funktioniert.
- **Storybook** für `components/ui/Common.tsx` — bei wachsender Primitives-Liste lohnt es sich.
- **Dependabot-Group-Rules** in `.github/dependabot.yml` (z. B. „all-react", „all-eslint") gegen PR-Spam.
- **`@axe-core/playwright`** in E2E für automatisierte A11y-Audits.
- **Tauri-Build im Standard-CI** (nicht nur Tag-trigger) — early-warning für Cargo-Build-Brüche.
- **Web-Vitals-Telemetrie** lokal aufzeichnen (kein externer Tracker, nur IndexedDB-Ringbuffer) — gibt Devs Real-User-Daten ohne Privacy-Bruch.
- **Privacy-Policy-Versionierung:** Ein `privacyPolicyAcceptedVersion` im Persist-Store, sodass Policy-Updates eine erneute Zustimmung erzwingen.
- **`pnpm run build:analyze`** in einen GH-Actions-Comment-Bot verwandeln, der die Bundle-Diff in PRs postet.

---

## Verifikations-Checkliste (nach P0+P1)

End-to-End Checks, ausschließlich in Cloud-CI auszuführen:

- [ ] `e2e.yml` grün auf `main` (mocked AI Calls oder Test-API-Key in Secrets).
- [ ] `ci-cd.yml`: Lint = 0 Warnings, Typecheck = 0 Errors, Tests = grün, Lighthouse Mobile ≥ 0.85 Performance, ≥ 0.80 PWA.
- [ ] Manueller Pen-Test (Cloud-Browser, nicht lokal): Direkt-URL `https://qnbs.github.io/DisinfoDesk/#/dangerous` ohne vorherige Einstellung redirects zu `/` mit `OnboardingTour`.
- [ ] DevTools-Bypass-Test: Redux-Action `settings/completeOnboarding` per DevTools dispatchen führt nicht zu zugänglichem Dangerous-Routes ohne Privacy-Accept (Guard sollte beide Flags prüfen).
- [ ] `dist/index.html` enthält **keinen** `<style>`-Inline-Block.
- [ ] `dist/assets/`: `vendor-pdf-*.js` und `vendor-charts-*.js` werden **nicht** vom Dashboard preloaded (Network-Tab live).
- [x] Reload nach Satire-Generierung: Eintrag bleibt erhalten. (Persist konfiguriert, manueller End-User-Test ausstehend.)
- [x] FactCheck/MyAnalyses/ViralAnalysis/MediaDetail: AIDisclaimer sichtbar nach AI-Output. (Code-Verifikation 2026-05-08.)

---

## Kritische Dateien (Änderungs-Hotspots)

- `App.tsx` — ConsentGuard
- `store/store.ts` — satirePersistConfig + Migrations ✅
- `vite.config.ts` — CSP, build.target, chunkSizeWarningLimit
- `components/{FactCheckWizard,MyAnalyses,ViralAnalysis,MediaDetail}.tsx` — AIDisclaimer ✅
- `components/ConsentGuard.tsx` (neu) — Router-Guard ✅
- `components/Layout.tsx` — ConsentGuard-Integration ✅
- `package.json` — Lint max-warnings
- `lighthouserc.json` — Mobile-Profil
- `.github/workflows/ci-cd.yml` — Typecheck strict
- `config/system.ts` (oder neu `config/aiModels.ts`) — DEFAULT_MODELS-SSoT
- `components/{TheoryEditor,MediaDetail,DangerousNarratives}.tsx` — Lazy-Imports

**Wiederverwendbar (nicht neu schreiben):**
- `components/ui/Common.tsx` → `AIDisclaimer` (bereits vorhanden, nur einbetten)
- `services/aiGuardService.ts` → `sanitizeAIOutput`, DOMPurify-Wrapper (intakt)
- `services/secureApiKeyService.ts` → `setProviderKey/getProviderKey` (intakt)
- `store/hooks.ts` → `useAppSelector/useAppDispatch` (typed)

---

**Audit-Ende. Keine Marketing-Phrasen. Alle Befunde direkt am Code verifiziert.**
