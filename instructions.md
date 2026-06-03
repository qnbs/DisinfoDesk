# DisinfoDesk Delivery Instructions

## 1. Zweck dieses Dokuments

`instructions.md` ist die operative Ausfuehrungsnorm fuer Mensch und AI-Agent.  
Es uebersetzt `PRD.md` in konkrete Umsetzungs-, Review- und Release-Regeln.

## 2. Prioritaetsreihenfolge bei Konflikten

1. Security und Datenintegritaet
2. Korrektheit und Determinismus
3. Produktanforderungen aus `PRD.md`
4. Performance und Developer Experience

## 3. Arbeitsmodus (Implementierung)

- Vor groesseren Aenderungen relevanten PRD-Abschnitt lesen.
- Vor Architektur- oder Modulumbauten zuerst Impact skizzieren.
- Nur notwendige Dateien aendern, keine ungezielte "Sweep"-Refactors.
- Bestehende Patterns respektieren, bevor neue eingefuehrt werden.

## 4. Security- und Secret-Policy

- Keine API-Keys, Tokens oder Credentials in Code, Logs, Testsnapshots.
- Secrets nur ueber sichere Kanaele laden (Runtime-KeyVault, kontrollierte Env-Kontexte).
- Eingaben validieren/sanitizen, bevor sie in AI-Aufrufe, DOM oder Persistenz gelangen.
- Error-Meldungen fuer Nutzer klar, intern technisch praezise, aber ohne sensitive Details.

## 5. Architektur- und Code-Regeln

- KISS und DRY als verbindliche Leitplanken.
- Komplexe Logik aus UI extrahieren (Services/Utils/Store).
- Dateien mit ueberhoehter Groesse oder Verantwortungsmix aufteilen.
- Externe Integrationen immer kapseln, nie verteilt im Komponentenbaum implementieren.

## 6. Testing-Policy (verbindlich)

- Tests muessen isoliert, reproduzierbar und deterministisch laufen.
- Fehlschlagende Tests duerfen nicht auskommentiert, stummgeschaltet oder uebersprungen werden, um CI zu erzwingen.
- Externe Abhaengigkeiten mocken/stubben.
- Bei Bugfixes: mindestens ein Test, der die Regression verhindert.

## 7. Definition of Done (DoD)

Eine Aufgabe ist erst fertig, wenn:

- Code kompiliert/lintet im erwarteten Projektkontext.
- Betroffene Tests geschrieben/aktualisiert und erfolgreich.
- Architektur- oder Workflowaenderungen dokumentiert sind.
- Risiken, Trade-offs und bekannte Restpunkte transparent benannt sind.

## 8. PR- und Review-Standard

- Kleine, klar fokussierte Aenderungen bevorzugen.
- PR-Beschreibung beantwortet: Problem, Loesung, Risiken, Testplan.
- Review-Fokus: Sicherheit, Regressionen, Datenfluss, Testqualitaet.
- Bei Konflikten zwischen "schnell" und "sauber": wartbare Loesung bevorzugen.

## 9. Incident- und Hotfix-Prozess

- Ursache vor Workaround verstehen.
- Minimalen sicheren Fix liefern, danach nachhaltigen Fix planen.
- Incident-Learnings in `.notes/meeting_notes.md` erfassen.
- Wiederkehrende Fehler in Regeln/Tests absichern.

## 10. Dokumentationspflicht

- Architekturentscheidungen und offene Fragen in `.notes/meeting_notes.md` fuehren.
- Produktaenderungen mit PRD-Scope auf `PRD.md` rueckspiegeln.
- Wenn neue dauerhafte Arbeitsnormen entstehen, passende `.cursor/rules/*.mdc` ergaenzen.
- Externe Mitwirkende und detaillierte Toolchain-/CI-Erklaerungen: `CONTRIBUTING.md`, `docs/INDEX.md`, `docs/I18N_MIGRATION.md` (UI-Strings).

## 11. MCP und Graphify (Cursor / Agents)

- **Graphify-MCP** ist fuer dieses Repo konfiguriert (`.cursor/mcp.json`, Server `graphify`). Vollstaendige Einrichtung, Tool-Liste, Troubleshooting: **`docs/GRAPHIFY_MCP.md`** und Regel **`860-graphify-master.mdc`**.
- Vor Tool-Aufrufen: **Schema/Descriptor** pruefen, keine Parameter raten.
- Keine irreversiblen oder produktiven Side-Effects ohne explizite Freigabe.
- Ergebnisse knapp dokumentieren (Quelle, Zeitpunkt, Relevanz).
- CLI-Fallback bei ausgeschaltetem MCP: `graphify query` / `path` / `explain`; Graph aktuell halten mit `graphify update .` oder `pnpm run graphify:update`.

## 12. Kommunikationsstil fuer Umsetzungen

- Kurz, praezise, umsetzungsorientiert.
- Keine Behauptungen ohne Verifikation.
- Unklarheiten frueh eskalieren statt implizit anzunehmen.

## 13. CI-Korrekturschleife (dauerhaft verbindlich)

Vollstaendige Referenz: **`docs/CI.md`**. Cursor-Regel: **`.cursor/rules/810-ci-correction-loop.mdc`**.

### Lokale Gates (1:1 zu GitHub Actions)

| Script | Inhalt |
| --- | --- |
| **`pnpm run ci:local`** | Lint → Typecheck → Coverage → Build (Job `ci` in `ci-cd.yml`) |
| **`pnpm run ci:predeploy`** | `ci:local` + Lighthouse (voller Release-Gate-Pfad) |
| **`pnpm run test:e2e`** | Playwright (paralleler Workflow `e2e.yml`) |

### OODA-Schleife (persistent & proaktiv)

1. **Observe:** Vor PR `pnpm run ci:local`; bei UI-Aenderungen zusaetzlich E2E; PR-Workflows auf GitHub pruefen; CodeQL/Dependabot proaktiv sichten.
2. **Orient:** CI-Fehler lokal mit **demselben Befehl** reproduzieren; Root Cause vor Symptom-Fix.
3. **Decide:** Gates nicht abschwaechen (`test.skip`, Coverage senken, `--max-warnings` erhoehen, `continue-on-error` ohne Freigabe).
4. **Act:** Fix + Regressionstest → `ci:local` → Push → CI erneut pruefen.
5. **Persist:** Learnings in `docs/CI.md`, `.cursor/rules/`, ggf. `SYSTEM_AUDIT` dokumentieren.

### Agent-Pflicht vor „fertig“

- `pnpm install --frozen-lockfile` bei Dep-/Lockfile-Aenderungen.
- **`pnpm run ci:local`** muss gruen sein; Ergebnis im PR/Commit-Kontext nennen.
- Workflow-Aenderungen: `docs/CI.md` + `CONTRIBUTING.md` §8 + diese Sektion aktualisieren.
