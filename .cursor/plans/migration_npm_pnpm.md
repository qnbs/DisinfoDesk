# Migration: npm → pnpm v11 — DisinfoDesk

> **Status**: WAITING FOR APPROVAL — bitte mit `PLAN GENEHMIGT` bestätigen, dann startet Phase 4.
> **Repo-Profil**: Single-Package (kein Monorepo), React 19 + Vite 6 + Vitest 2 + Playwright 1.58 + Tauri.
> **Erstellt**: 2026-05-05 — Cursor Composer 2 Plan-Mode.
> **Siehe auch:** [docs/GRAPHIFY_MCP.md](../../docs/GRAPHIFY_MCP.md) (Agent/IDE-Tooling, unabhängig von pnpm).

---

## 0. Vertragliche Festlegungen (aus Phase 2)

| Schalter | Wert | Begründung |
| --- | --- | --- |
| `minimumReleaseAge` | `4320` (72 h) | Verschärfter Supply-Chain-Schutz für Disinfo-Forschungs-PWA mit AI-Provider-SDKs. |
| Peer-Strategie | `peerDependencyRules` mit `allowedVersions` + gezieltes `ignoreMissing` | KISS/DRY-konform, vermeidet `shamefully-hoist`. |
| Node-Runtime | `devEngines.runtime` (`>=22.11.0`, `onFail: 'error'`) | Fail-fast, deterministisch, Corepack-kompatibel. |
| Package Manager | `pnpm@11.x` (latest stable) via Corepack | Aktivierung über `corepack enable` in CI/Docker. |

---

## 1. Pre-Flight: Sicherheits- und Operativ-Checkliste (manuell, vor Phase 4)

- [ ] **Agent Review Tab geschlossen** (verhindert Race-Conditions bei Multi-File-Writes).
- [ ] **Format-on-Save deaktiviert** (Prettier/ESLint pausiert, bis Migration abgeschlossen).
- [ ] **Defensiver Commit auf `main`** vor Phase-4-Start: `git add -A && git commit -m "pre-pnpm-migration baseline"`.
- [ ] **Branch erstellen**: `git switch -c chore/pnpm-v11-migration`.
- [ ] **Node 22.11+ aktiv**: `node --version` → ≥ v22.11.0.
- [ ] **Corepack aktiv**: `corepack enable` lokal.

---

## 2. Bestehende npm-Surface (Inventur)

| Datei | Relevante Stelle | Aktion |
| --- | --- | --- |
| [`package.json`](../../package.json) | Z. 17–31 Scripts (`predeploy`, `test:e2e`), keine `engines`/`packageManager` | Schritt 1, 4 |
| [`package-lock.json`](../../package-lock.json) | 470 KB, npm v3 lockfile | Schritt 1 (Import + Delete) |
| [`Dockerfile`](../../Dockerfile) | Z. 7–18 `node:22-alpine` + `npm ci --ignore-scripts` + `npm run build` | Schritt 5 |
| [`.dockerignore`](../../.dockerignore) | Keine pnpm-Store-Excludes | Schritt 5 |
| [`docker-compose.yml`](../../docker-compose.yml) | Keine npm-Aufrufe direkt | Unverändert |
| [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml) | `cache: 'npm'` + `npm ci` + `npm run *` | Schritt 5 |
| [`.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml) | `cache: 'npm'` + `npm ci` + `npx playwright` | Schritt 5 |
| [`.github/workflows/tauri.yml`](../../.github/workflows/tauri.yml) | `cache: 'npm'` + `npm ci` | Schritt 5 |
| [`.github/workflows/codeql.yml`](../../.github/workflows/codeql.yml) | Autobuild (kein npm) | Unverändert |
| [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json) | Z. 9–10 `beforeBuildCommand: "npm run build"`, `beforeDevCommand: "npm run dev"` | Schritt 4 |
| [`playwright.config.ts`](../../playwright.config.ts) | Z. 26 `command: 'npm run preview'` | Schritt 4 |
| [`README.md`](../../README.md) | 21 Treffer (DE+EN-Sektionen) | Schritt 4 |
| [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) | 3 `npm`-Treffer | Schritt 4 |
| `.npmrc` (Root + Home) | **Existiert nicht** | Greenfield für `pnpm-workspace.yaml` |

### Lifecycle-Skript-Inventar (für `onlyBuiltDependencies`)

Aus dem Dependency-Graphen identifizierte native Build-Targets (pnpm v11 blockt Lifecycle-Scripts standardmäßig):

- `@tailwindcss/oxide` — Rust/NAPI Tailwind-v4-Engine.
- `esbuild` — postinstall (binary download).
- `@swc/core` — postinstall via `@vitejs/plugin-react-swc`.
- `onnxruntime-node` — native binary (von `@xenova/transformers` für Node-Path; im Browser harmlos, aber wird beim Install gezogen).
- `core-js` — postinstall (kann auch geblockt bleiben, nicht zwingend).

---

## 3. Phasen-Aufbau (5 Schritte)

### Schritt 1 — Lockfile-Transformation (deterministischer Wechsel)

**Ziel**: `package-lock.json` → `pnpm-lock.yaml` ohne Versions-Drift.

1. **Pre-Commit-Marker**: `git add -A && git commit -m "pre-agent-phase-1"`.
2. **`packageManager`-Pin** in [`package.json`](../../package.json): füge nach `"type": "module",` ein:
   ```json
   "packageManager": "pnpm@11.0.0",
   "devEngines": {
     "runtime": {
       "name": "node",
       "version": ">=22.11.0",
       "onFail": "error"
     },
     "packageManager": {
       "name": "pnpm",
       "version": "^11.0.0",
       "onFail": "error"
     }
   },
   ```
   Die exakte v11-Patch-Version wird über `corepack prepare pnpm@11.0.0 --activate` gesetzt; `^11.0.0` in `devEngines` erlaubt Patch-Updates.
3. **Lockfile-Import** (deterministisch): `pnpm import` — liest `package-lock.json` und generiert `pnpm-lock.yaml` mit identischen aufgelösten Versionen.
4. **Cleanup**: `rm package-lock.json && rm -rf node_modules`.
5. **Verify-Gate**: `pnpm-lock.yaml` muss erstellt sein, `git status` zeigt 1 added (`pnpm-lock.yaml`) + 1 deleted (`package-lock.json`) + 1 modified (`package.json`).

### Schritt 2 — pnpm-v11-Konfiguration

**Ziel**: `pnpm-workspace.yaml` als zentraler Settings-Träger (camelCase, ersetzt fehlende `.npmrc`).

1. **Pre-Commit-Marker**: `git add -A && git commit -m "pre-agent-phase-2"`.
2. **Datei `pnpm-workspace.yaml`** im Repo-Root anlegen:
   ```yaml
   # pnpm v11 Settings (camelCase) — ersetzt klassische .npmrc
   # Single-Package-Repo: keine 'packages:'-Liste nötig.

   # Supply-Chain-Härtung: 72h Cooldown für neue Releases
   minimumReleaseAge: 4320
   minimumReleaseAgeExclude: []

   # Lifecycle-Skripte: explizite Allowlist (v11-Default: blockiert)
   onlyBuiltDependencies:
     - "@tailwindcss/oxide"
     - "esbuild"
     - "@swc/core"
     - "onnxruntime-node"

   # Peer-Dependency-Auflösung: gezielte Regeln statt shamefully-hoist
   peerDependencyRules:
     allowedVersions:
       react: "19"
       react-dom: "19"
     ignoreMissing:
       - "@types/react"
       - "@types/react-dom"

   # Performance & Determinismus
   autoInstallPeers: true
   strictPeerDependencies: false
   dedupePeerDependents: true
   resolutionMode: highest

   # Reproduzierbare Installs (CI-Default)
   verifyDepsBeforeRun: warn
   ```
3. **Umgebungsvariablen-Migration** (sofern in CI/dev verwendet): `npm_config_*` → `pnpm_config_*`. Aktuell **keine** im Repo gefunden — Schritt entfällt, dokumentiert in `README.md`.
4. **Verify-Gate**: `pnpm config list` zeigt `minimumReleaseAge=4320`, `onlyBuiltDependencies` korrekt geparst.

### Schritt 3 — Abhängigkeits-Installation & Konfliktlösung

**Ziel**: `pnpm install` läuft fehlerfrei, Vite-Build resolved alle Deps trotz strikter Isolation.

1. **Pre-Commit-Marker**: `git add -A && git commit -m "pre-agent-phase-3"`.
2. **Frischer Install**: `pnpm install --frozen-lockfile=false` (erste Iteration, da Lock möglicherweise erweitert wird durch `peerDependencyRules`).
3. **Approve-Builds**: `pnpm approve-builds` interaktiv durchgehen, Allowlist gegen `onlyBuiltDependencies` validieren. Falls neue Pakete auftauchen → in `pnpm-workspace.yaml` ergänzen.
4. **Erste Verifikation**:
   - `pnpm exec tsc --noEmit` — TypeScript muss grün sein.
   - `pnpm run build` — Vite-Build muss durchlaufen (Hauptrisiko: `manualChunks` in [`vite.config.ts`](../../vite.config.ts) Z. 222–230 referenziert `recharts`, `d3-`, `jspdf`, `html2canvas`, `@xenova/transformers`, `onnxruntime` — String-Match auf Resolve-Pfad bleibt im pnpm-Layout erhalten, da Pfade weiterhin den Paketnamen enthalten).
5. **Falls "Rollup/Vite failed to resolve …"** auftritt:
   - Ursache 1: Phantom-Dep ⇒ als `direct dependency` deklarieren (`pnpm add <paket>`).
   - Ursache 2: Peer-Range-Konflikt ⇒ `peerDependencyRules.allowedVersions` erweitern.
   - Ursache 3: Falsch resolvierter `manualChunks`-Pfad ⇒ `id.includes(...)` in `vite.config.ts` an pnpm-Pfad-Schema (`.pnpm/<pkg>@<ver>/...`) anpassen — voraussichtlich nicht nötig, da Substring-Match weiterhin greift.
6. **Lockfile-Refresh**: `pnpm install --frozen-lockfile` (zweite Iteration) muss ohne Lockfile-Änderung durchlaufen.
7. **Verify-Gate**: `pnpm exec tsc --noEmit` ✓, `pnpm run build` ✓, `pnpm run test:ci` ✓.

### Schritt 4 — Skript-Modernisierung

**Ziel**: Alle `npm`/`npx`-Aufrufe → `pnpm`/`pnpm exec`/`pnpm dlx`.

#### 4a) [`package.json`](../../package.json) Scripts

```diff
- "test:e2e": "npx playwright test",
- "test:e2e:ui": "npx playwright test --ui",
+ "test:e2e": "pnpm exec playwright test",
+ "test:e2e:ui": "pnpm exec playwright test --ui",
- "predeploy": "npm run lint && npm run typecheck && npm run build",
+ "predeploy": "pnpm run lint && pnpm run typecheck && pnpm run build",
```

> Hinweis: `pnpm exec` (statt `pnpm dlx`) bevorzugt lokal installierte `devDependency` (`@playwright/test`) — deterministisch und ohne Netzwerk.

#### 4b) [`src-tauri/tauri.conf.json`](../../src-tauri/tauri.conf.json) Z. 9–10

```diff
- "beforeBuildCommand": "npm run build",
- "beforeDevCommand": "npm run dev"
+ "beforeBuildCommand": "pnpm run build",
+ "beforeDevCommand": "pnpm run dev"
```

#### 4c) [`playwright.config.ts`](../../playwright.config.ts) Z. 26

```diff
-    command: 'npm run preview',
+    command: 'pnpm run preview',
```

#### 4d) Dokumentation

- [`README.md`](../../README.md) — 21 Treffer in DE+EN-Sektion. Suchen: `npm ci`, `npm run *`. Ersetzen: `pnpm install --frozen-lockfile`, `pnpm run *`.
- [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md) — 3 Treffer (Z. 65–67). Analog ersetzen.

#### 4e) Verify-Gate

- `grep -rE "(npm |npx )" --include="*.{json,ts,tsx,yml,md,Dockerfile}" .` darf nur in `node_modules/`, `package-lock.json` (bereits gelöscht) oder Strings, die nicht zu Build/CI/Docs gehören, treffen. Falsche Treffer manuell korrigieren.

### Schritt 5 — CI/CD & Docker

**Ziel**: GitHub Actions + Dockerfile nutzen Corepack, lesen `packageManager` aus `package.json`, BuildKit-Cache-Mount für pnpm-Store.

#### 5a) [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml)

Ersetze die Setup-Steps in **Job `ci`**:

```yaml
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup pnpm (read version from package.json)
        uses: pnpm/action-setup@v6
        # Kein 'version:' Feld -> liest packageManager aus package.json

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Lint codebase
        run: pnpm run lint

      - name: TypeScript type check
        run: pnpm run typecheck

      - name: Run unit tests with coverage
        run: pnpm run test:ci -- --coverage

      # ... upload-artifact bleibt unverändert ...

      - name: Build production bundle
        run: pnpm run build
```

> Wichtig: `pnpm/action-setup@v6` kommt **vor** `setup-node@v4`, sonst kann `cache: 'pnpm'` den pnpm-Store nicht finden.

#### 5b) [`.github/workflows/e2e.yml`](../../.github/workflows/e2e.yml)

```diff
       - uses: actions/checkout@v4

+      - uses: pnpm/action-setup@v6
+
       - uses: actions/setup-node@v4
         with:
           node-version: 22
-          cache: npm
+          cache: pnpm

       - name: Install dependencies
-        run: npm ci
+        run: pnpm install --frozen-lockfile

       - name: Install Playwright Browsers
-        run: npx playwright install chromium --with-deps
+        run: pnpm exec playwright install chromium --with-deps

       - name: Build
-        run: npm run build
+        run: pnpm run build

       - name: Run E2E Tests
-        run: npx playwright test
+        run: pnpm exec playwright test
```

#### 5c) [`.github/workflows/tauri.yml`](../../.github/workflows/tauri.yml)

```diff
       - name: Setup Node.js
         uses: actions/setup-node@v4
         with:
           node-version: 22
-          cache: 'npm'
+          cache: 'pnpm'
+
+      - name: Setup pnpm
+        uses: pnpm/action-setup@v6
       # ...
       - name: Install frontend dependencies
-        run: npm ci
+        run: pnpm install --frozen-lockfile
```

> `pnpm/action-setup@v6` muss vor `setup-node` stehen — Reihenfolge in `tauri.yml` entsprechend umsortieren.

#### 5d) [`.github/workflows/codeql.yml`](../../.github/workflows/codeql.yml)

CodeQL nutzt Autobuild — kein npm-Aufruf direkt. **Aber**: Autobuild scannt `package.json` und installiert via npm, falls keine pnpm-Konfig erkannt wird. Lösung: Manueller Build-Step **vor** Autobuild:

```yaml
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      # ... dann Autobuild oder explizit ersetzen durch:
      # - run: pnpm run build
```

#### 5e) [`Dockerfile`](../../Dockerfile)

Migration zu Multi-Stage mit Corepack + BuildKit-Cache-Mount:

```dockerfile
# syntax=docker/dockerfile:1.7
# ╔══════════════════════════════════════════════════════════════════╗
# ║  DisinfoDesk — Production Docker Image (pnpm v11)             ║
# ║  Multi-stage: deps → build → nginx                             ║
# ╚══════════════════════════════════════════════════════════════════╝

# Stage 1: dependency layer (cacheable)
FROM node:22-alpine AS deps
WORKDIR /app

# Corepack aktivieren -> pnpm@11 aus packageManager-Feld
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --frozen-lockfile --prod=false

# Stage 2: build
FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY . .
RUN pnpm run build

# Stage 3: serve
FROM nginx:1.27-alpine AS production
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
RUN chown -R appuser:appgroup /usr/share/nginx/html /var/cache/nginx /var/log/nginx && \
    touch /var/run/nginx.pid && chown appuser:appgroup /var/run/nginx.pid
USER appuser
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:8080/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
```

> Wichtige Änderungen:
> - `# syntax=docker/dockerfile:1.7` Header für BuildKit-Cache-Mounts.
> - `corepack enable` ersetzt manuelle pnpm-Installation.
> - `--mount=type=cache,id=pnpm,target=/pnpm/store` — Cache überlebt zwischen Builds (entkoppelt vom Layer-Cache).
> - 3-stufiges Layering (`deps` → `builder` → `production`) für maximale Layer-Cacheability.
> - `pnpm install` ersetzt `npm ci --ignore-scripts` — Lifecycle-Scripts laufen nur für Pakete in `onlyBuiltDependencies`.

#### 5f) [`.dockerignore`](../../.dockerignore)

```diff
+# pnpm
+.pnpm-store/
```

#### 5g) Verify-Gate

- `act -j ci` lokal (oder PR-Push) → CI grün.
- `docker buildx build --no-cache .` → Image baut, ist <100 MB final.
- `docker compose up` → App auf `:8080` erreichbar, Healthcheck grün.

---

## 4. Phase-4 Execution Protocol

Nach `PLAN GENEHMIGT`:

1. Schritte 1–5 sequenziell ausführen, **jeweils mit `pre-agent-phase-N` Pre-Commit**.
2. Nach jedem Schritt: Verify-Gate (siehe oben). Bei rotem Gate: **STOP**, Graphify-Kontext nutzen (`graphify update . && graphify query "<warum bricht X>"`), Plan-Update vorschlagen.
3. Nach Schritt 5: `pnpm exec tsc --noEmit && pnpm run lint && pnpm run test:ci && pnpm run build && pnpm run test:e2e`.
4. Final-Commit: `chore(deps): migrate npm → pnpm v11 (lockfile, CI, Docker)` mit signierter Trailer.
5. **Graph-Sync**: `graphify update .` (laut Workspace-Rule).
6. PR öffnen mit Migrations-Summary, Smoke-Tests-Liste, Rollback-Anleitung (`git revert <commit>` + `pnpm-lock.yaml` löschen + `npm install`).

---

## 5. Rollback-Plan (für den Notfall)

Falls Schritt 3 oder 5 unbehebbar bricht:

```bash
git switch main
git branch -D chore/pnpm-v11-migration
rm -rf node_modules pnpm-lock.yaml pnpm-workspace.yaml
git checkout package.json package-lock.json Dockerfile .github playwright.config.ts src-tauri/tauri.conf.json
npm ci
```

Danach: Graphify-Kontext nutzen, Ursache analysieren, Plan überarbeiten.

---

## 6. Akzeptanzkriterien (Definition of Done)

- [ ] `pnpm-lock.yaml` existiert, `package-lock.json` ist gelöscht.
- [ ] `pnpm-workspace.yaml` enthält alle Settings aus Phase 0.
- [ ] `package.json` hat `packageManager` + `devEngines.runtime`.
- [ ] Keine `npm `/`npx ` Aufrufe in Source-Code, CI, Docker, Tauri-Config (Ausnahme: README-Hinweise auf alte Versionen / Migration-Notes).
- [ ] Alle 4 GitHub-Workflows nutzen `pnpm/action-setup@v6` ohne hardcoded version.
- [ ] Dockerfile: 3-Stage, Corepack, BuildKit-Cache-Mount.
- [ ] `pnpm exec tsc --noEmit` ✓
- [ ] `pnpm run lint` ✓ (≤300 warnings)
- [ ] `pnpm run test:ci` ✓ (alle Vitest-Tests grün, kein Skip/Auskommentieren — siehe `.cursor/rules/800-testing-standards.mdc`)
- [ ] `pnpm run test:e2e` ✓ (Playwright)
- [ ] `pnpm run build` ✓ (Vite production bundle erfolgreich)
- [ ] `docker compose up` ✓ + Healthcheck grün
- [ ] `graphify update .` erfolgreich (Workspace-Rule).
- [ ] README-Sektionen (DE+EN) auf pnpm umgeschrieben.

---

## 7. Antwort-Erwartung

Antworte mit `PLAN GENEHMIGT`, um Phase 4 zu starten. Antworte mit konkreten Änderungswünschen, falls einzelne Schritte angepasst werden sollen.
