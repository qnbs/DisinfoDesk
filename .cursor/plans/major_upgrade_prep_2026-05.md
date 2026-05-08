# Major Upgrade Preparation — 2026-05

## Ziel
Diese Vorbereitung ist für den nächsten **Plan-Mode Lauf** gedacht, um große Upgrades sicher, schnell und in sauber getrennten Wellen auszuführen.

## Aktueller Stand (nach Housekeeping)
- Package Manager: `pnpm@11.0.5` mit Node-Runtime-Guard `>=22.11.0` in [`package.json`](../../package.json).
- Supply-Chain Guard: `minimumReleaseAge: 4320` in [`pnpm-workspace.yaml`](../../pnpm-workspace.yaml).
- Knowledge-Graph / Cursor-MCP: [`docs/GRAPHIFY_MCP.md`](../../docs/GRAPHIFY_MCP.md), optional CI: [`.github/workflows/graphify-graph.yml`](../../.github/workflows/graphify-graph.yml).
- CI bereits pnpm-basiert in:
  - [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml)
  - [`.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml)
  - [`.github/workflows/codeql.yml`](../../.github/workflows/codeql.yml)
  - [`.github/workflows/tauri.yml`](../../.github/workflows/tauri.yml)
  - optional: [`.github/workflows/graphify-graph.yml`](../../.github/workflows/graphify-graph.yml) (manuell)

## Offene Major-Kandidaten (aus `pnpm outdated --long`)

### Hohe Relevanz / Höheres Risiko
- `vite` `6.4.1 -> 8.0.10`
- `vitest` `2.1.9 -> 4.1.5`
- `@vitest/coverage-v8` `2.1.9 -> 4.1.5`
- `typescript` `5.8.3 -> 6.0.3`
- `react-router-dom` `6.30.3 -> 7.14.2`
- `eslint` `9.39.4 -> 10.3.0`
- `@eslint/js` `9.39.4 -> 10.0.1`
- `eslint-plugin-react-hooks` `5.2.0 -> 7.1.1`

### Mittlere Relevanz / Mittleres Risiko
- `jsdom` `25.0.1 -> 29.1.1`
- `@types/node` `22.19.15 -> 25.6.0`
- `globals` `15.15.0 -> 17.6.0`

### Potenziell hoher Migrationsaufwand trotz "nur" Major
- `lucide-react` `0.555.0 -> 1.14.0` (Icon-Exports/Tree-Shaking/API-Änderungen prüfen)

## Architektur-Risiko-Hotspots im Repo
- Router-Migration berührt `createHashRouter`-Flow in [`App.tsx`](App.tsx) und Seitennavigation.
- Build-Stack hängt an Vite + SWC + PWA in [`vite.config.ts`](vite.config.ts).
- E2E ist empfindlich auf Onboarding-/Dialog-Timing (`e2e/app.spec.ts`).
- Tauri Build-Integration hängt an Frontend-Build-Kommandos in [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json).

## Empfohlene Upgrade-Wellen (optimal für Review + Rollback)

### Welle A — Linting-Stack
- `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `globals`
- Ziel: lint stabil, keine Runtime-Änderung.
- Gate:
  - `pnpm run lint`
  - `pnpm exec tsc --noEmit`

### Welle B — Test-Stack
- `vitest`, `@vitest/coverage-v8`, `jsdom`
- Ziel: Unit-/Integrationstests auf neuem Runner.
- Gate:
  - `pnpm run test:ci`
  - `pnpm run lint`

### Welle C — Build-Stack
- `vite` + ggf. kompatible Plugin-Updates (`@vitejs/plugin-react-swc`, `vite-plugin-pwa` nur falls nötig)
- Ziel: Build/Preview/PWA stabil.
- Gate:
  - `pnpm run build`
  - `pnpm run preview` Smoke
  - Cloud CI: e2e

### Welle D — Type-Stack
- `typescript`, `@types/node`
- Ziel: Typprüfung und Tooling-API stabil.
- Gate:
  - `pnpm exec tsc --noEmit`
  - `pnpm run test:ci`

### Welle E — Router + UI-Major
- `react-router-dom@7`, optional separat `lucide-react@1`
- Ziel: Navigation + Lazy Routes + Hash Routing stabil.
- Gate:
  - `pnpm run build`
  - Cloud CI e2e (Pfad-/Dialog-Szenarien)
  - Manuelle Navigation-Smoketests

## Reihenfolgeempfehlung
1. A (Lint)
2. B (Test)
3. D (TypeScript)
4. C (Vite)
5. E (Router + Lucide)

Begründung: Erst Entwicklungs-/Diagnosewerkzeuge stabilisieren, dann Compiler/Build, dann Routing/UI (höchstes User-facing Risiko).

## Operatives Protokoll für jede Welle
- Eigener Branch pro Welle: `chore/upgrade-wave-<letter>-<topic>`
- Vor Änderung: `git add -A && git commit -m "pre-wave-<letter>"`
- Nach Änderung: nur betroffene Lockfile-/Config-Dateien committen
- Keine lokalen schweren Läufe: E2E ausschließlich Cloud CI

## Vorbereitete Plan-Mode Eingabe (Copy/Paste)
"Erstelle einen detaillierten Ausführungsplan für **Welle <A|B|C|D|E>** aus `.cursor/plans/major_upgrade_prep_2026-05.md`. 
Nutze strikt das Wave-Protokoll, führe nur diese Welle aus (kein Scope-Creep), definiere konkrete File-Edits, Validierungskommandos und Rollback-Schritte. 
E2E und schwere Läufe nur in Cloud CI." 

## Was bewusst noch NICHT gemacht wurde
- Keine Major-Upgrades implementiert.
- Keine neue Dependabot-Konfiguration geändert.
- Keine CI-Strukturänderung außerhalb der bereits gemergten pnpm-Migration.
