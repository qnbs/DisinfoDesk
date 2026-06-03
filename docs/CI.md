# DisinfoDesk — CI/CD Referenz & Korrekturschleife

Zentrale Referenz für GitHub Actions, lokale Gates und den **persistenten proaktiven CI-Korrekturmodus** (OODA-Schleife). Ergänzt [`CONTRIBUTING.md`](../CONTRIBUTING.md) §8 und [`instructions.md`](../instructions.md) §13.

---

## 1. Workflow-Landschaft

| Workflow | Datei | Trigger | Rolle |
| --- | --- | --- | --- |
| **CI/CD Pipeline** | [`ci-cd.yml`](../.github/workflows/ci-cd.yml) | `push`/`PR` → `main` | Lint → Typecheck → Coverage → Build → Lighthouse; auf `main`: Docker push + GitHub Pages |
| **E2E Tests** | [`e2e.yml`](../.github/workflows/e2e.yml) | `push`/`PR` → `main` | Playwright (Chromium), paralleler Build |
| **CodeQL** | [`codeql.yml`](../.github/workflows/codeql.yml) | `push`/`PR`/`main`, wöchentlich Mo 04:00 UTC | Static analysis (`security-extended,security-and-quality`) |
| **Tauri Smoke** | [`tauri-smoke.yml`](../.github/workflows/tauri-smoke.yml) | `push`/`PR` → `main` | Linux `cargo check` + `cargo test` + Frontend-Build |
| **Tauri Release** | [`tauri.yml`](../.github/workflows/tauri.yml) | Tags `v*` / manual | Multi-Plattform-Desktop-Builds |
| **Graphify Graph** | [`graphify-graph.yml`](../.github/workflows/graphify-graph.yml) | **manual** | Optional: `graphify-out/` regenerieren |

**Shared Setup:** [`.github/actions/setup-node-pnpm`](../.github/actions/setup-node-pnpm/action.yml) — `pnpm install --frozen-lockfile`, Node 22, pnpm-Cache.

---

## 2. Lokale Gates (1:1 zu CI)

| Script | Entspricht | Inhalt |
| --- | --- | --- |
| **`pnpm run ci:local`** | Job `ci` in `ci-cd.yml` (ohne Lighthouse) | `lint` → `typecheck` → `test:coverage` → `build` |
| **`pnpm run ci:predeploy`** | `ci`-Job + Lighthouse | `ci:local` → `lighthouse:ci` |
| **`pnpm run predeploy`** | Alias | identisch zu `ci:predeploy` |

**Vor jedem Push (Minimum):**

```bash
pnpm install --frozen-lockfile
pnpm run ci:local
```

**Bei UI-/Routing-/Bundle-Änderungen zusätzlich:**

```bash
pnpm exec playwright install chromium   # einmalig pro VM
pnpm run test:e2e
```

**Bei Release-Kandidaten:** `pnpm run ci:predeploy` + [`docs/release_checklist.md`](./release_checklist.md) Gate 7.

---

## 3. CI-Korrekturschleife (OODA — dauerhaft verbindlich)

Jeder Mensch und Agent arbeitet in dieser Schleife — **auch wenn CI gerade grün ist** (proaktiv: Drift erkennen, bevor GitHub rot wird).

```text
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  OBSERVE    │ ──► │   ORIENT    │ ──► │   DECIDE    │ ──► │    ACT      │
│  Beobachten │     │  Einordnen  │     │  Entscheiden│     │  Handeln    │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
       ▲                                                            │
       └──────────────────── PERSIST (dokumentieren) ◄────────────────┘
```

### OBSERVE — Beobachten

- Vor PR-Abschluss: **`pnpm run ci:local`** lokal ausführen (nicht nur einzelne Tests).
- PR offen: alle Workflow-Runs auf GitHub prüfen (`ci-cd`, `e2e`, `codeql`, `tauri-smoke`).
- Bei grünem CI: wöchentlich CodeQL-Alerts und Dependabot-PRs sichten.
- Lockfile-Drift: Warnung `node_modules out of sync` → sofort `pnpm install --frozen-lockfile`.

### ORIENT — Einordnen

- Fehler **lokal reproduzieren** (gleicher Befehl wie in der Workflow-Log-Zeile).
- CI vs. lokal vergleichen: Node-Version, `CI=true`, fehlende Playwright-Browser, Artefakt-Pfade.
- Root Cause vor Symptom-Fix (z. B. Coverage-Threshold vs. fehlender Test vs. falscher Exclude).

### DECIDE — Entscheiden

- **Fix an der Quelle** — keine Gate-Abschwächung ohne Maintainer-Freigabe und Doku-Begründung.
- **Verboten:** `test.skip`, auskommentierte Assertions, `--max-warnings` erhöhen, Coverage-Thresholds senken, `continue-on-error` für blockierende Gates.
- Bei Workflow-Änderungen: **`docs/CI.md`**, **`CONTRIBUTING.md` §8**, ggf. **`.cursor/rules/810-ci-correction-loop.mdc`** aktualisieren.

### ACT — Handeln

1. Minimalen Fix + Regressionstest (wenn sinnvoll).
2. `pnpm run ci:local` (bzw. `ci:predeploy` bei Lighthouse-relevanten Änderungen).
3. Commit pushen; CI erneut beobachten bis grün.

### PERSIST — Dokumentieren (Schleife schließen)

- Wiederkehrende Fehlerklasse → Regel in `.cursor/rules/` oder Abschnitt in `instructions.md`.
- Architektur-/Gate-Änderung → `docs/SYSTEM_AUDIT_*.md`, `docs/INDEX.md`.
- Security-Fund → CodeQL-Config / CSP / `001-core-security.mdc`.

---

## 4. Blockierende Gates (Hard Stops)

| Gate | Befehl / Ort | Schwelle |
| --- | --- | --- |
| ESLint | `pnpm run lint` | `--max-warnings 0` |
| TypeScript | `pnpm run typecheck` | `strict`, `noUnusedLocals`, `noUnusedParameters` |
| Unit + Coverage | `pnpm run test:coverage` | Global 85% lines/statements; per-path in `vitest.config.ts` |
| Production Build | `pnpm run build` | Vite 8 / Rolldown, CSP-Injection |
| Lighthouse | `lighthouse:ci` | `lighthouserc.json` + `budget.json` (sync halten!) |
| E2E | `pnpm run test:e2e` | Playwright, `forbidOnly` in CI |
| CodeQL | GitHub Security tab | Alerts zeitnah triagieren |
| Tauri Smoke | `tauri-smoke.yml` | `cargo check` + `cargo test` |

---

## 5. Artefakte & Pfade

| Artefakt | CI-Pfad | Lokal |
| --- | --- | --- |
| Coverage HTML/JSON | `apps/web/coverage/` (Upload 7 Tage) | `apps/web/coverage/` |
| Production `dist` | `apps/web/dist` (Upload 3 Tage) | `apps/web/dist/` |
| Playwright Report | `apps/web/playwright-report/` | `apps/web/playwright-report/` |
| Lighthouse | LHCI temporary storage + Workflow-Artefakte | `.lighthouseci/` |

---

## 6. Häufige Drift-Fallen

| Symptom | Ursache | Fix |
| --- | --- | --- |
| Typecheck lokal rot, CI grün (oder umgekehrt) | `node_modules` nicht frozen | `pnpm install --frozen-lockfile` |
| E2E lokal ok, CI fail | Browser fehlt | `pnpm exec playwright install chromium --with-deps` |
| Coverage lokal ok, CI fail | Andere Vitest-Version / kein `--coverage` | `pnpm run test:coverage` (nicht nur `test:ci`) |
| Lighthouse lokal fail | Kein frischer Build | `pnpm run build && pnpm run lighthouse:ci` |
| Playwright-Report leer in CI | Falscher Upload-Pfad | Report liegt unter `apps/web/playwright-report/` |

---

## 7. Agent-Pflichten (Cursor / Copilot / Cloud)

Siehe auch [`.cursor/rules/810-ci-correction-loop.mdc`](../.cursor/rules/810-ci-correction-loop.mdc):

1. **Vor „fertig“:** `pnpm run ci:local` ausführen und Ergebnis melden.
2. **Bei CI-Rot auf PR:** lokal reproduzieren, fixen, erneut gate — nicht den Maintainer bitten, ohne Fix-Versuch.
3. **Workflow-/Gate-Änderung:** dieses Dokument + CONTRIBUTING + instructions §13 + betroffene Agent-Dateien.
4. **Keine Secrets** in Logs, Artefakten, Test-Snapshots.
5. **CodeQL/Dependabot:** proaktiv triagieren, nicht ignorieren.

---

## 8. Verwandte Dokumente

- [`CONTRIBUTING.md`](../CONTRIBUTING.md) — Contributor-Workflow
- [`instructions.md`](../instructions.md) §13 — CI-Korrekturschleife (normativ)
- [`release_checklist.md`](./release_checklist.md) — Gate 7 CI/CD
- [`AGENTS.md`](../AGENTS.md) / [`CLAUDE.md`](../CLAUDE.md) — Agent-Schnellreferenz
