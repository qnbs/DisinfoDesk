# DisinfoDesk Release Checklist (Executable)

## Zweck

Diese Checkliste operationalisiert `PRD.md` und `instructions.md` in pruefbare Release-Gates.  
Jeder Punkt muss explizit mit `[x]`, `[ ]` oder `N/A` markiert werden.

## Nutzung

- Pro Release-Kandidaten genau eine Instanz dieser Checkliste ausfuellen.
- Blockierende Punkte duerfen nicht mit "spaeter" markiert werden.
- Bei `N/A` kurze Begruendung angeben.
- Bei Abweichungen: Risiko, Owner und Zieltermin dokumentieren.

## Release-Metadaten

- Release-ID:
- Branch/Commit:
- Datum:
- Verantwortlich:
- Scope (Kurzbeschreibung):
- Risiko-Level (Low/Medium/High):

---

## Gate 0 - Scope und PRD-Fit

- [ ] Scope ist mit `PRD.md` konsistent und auf Kernziele ausgerichtet.
- [ ] Nicht-Ziele aus `PRD.md` werden nicht versehentlich adressiert.
- [ ] Aenderungen an Produktverhalten sind in PR/Changelog klar beschrieben.
- [ ] Bei Scope-Shift wurde `PRD.md` aktualisiert.

**Nachweise/Notizen:**

---

## Gate 1 - Security und Datenintegritaet (hartes Gate)

- [ ] Keine Secrets/Credentials im Code, Logs, Snapshots oder Artefakten.
- [ ] Secret-Handling folgt den Projektregeln (`.env`/KeyVault, kein Hardcoding).
- [ ] Eingaben werden vor AI-Aufruf/DOM/Persistenz validiert oder sanitiziert.
- [ ] Fehlerbehandlung enthaelt keine sensitiven Informationen.
- [ ] Datenpersistenz bleibt verschluesselt bzw. in bestehender Sicherheitsarchitektur eingebettet.
- [ ] Integritaets- und Migrationspfade wurden bei Persistenzaenderungen beruecksichtigt.

**Security-Befund:**

---

## Gate 2 - Korrektheit und Determinismus (hartes Gate)

- [ ] Relevante Tests wurden hinzugefuegt oder aktualisiert (Regression abgesichert).
- [ ] Tests laufen deterministisch (keine flakigen, zeit-/zustandsabhaengigen Seiteneffekte).
- [ ] Kein Auskommentieren/Skippen von fehlschlagenden Tests zur CI-Erzwingung.
- [ ] Externe Abhaengigkeiten sind in Tests sauber gemockt/stubbed.
- [ ] Kritische Flows sind funktional nachvollziehbar und reproduzierbar.

**Test-Befund:**

---

## Gate 3 - Architektur und Wartbarkeit

- [ ] KISS/DRY eingehalten; keine unnötigen Abstraktionsspruenge.
- [ ] Verantwortlichkeiten sind klar getrennt (UI/Store/Service/Utils).
- [ ] Komplexe Logik wurde aus UI heraus in testbare Module extrahiert.
- [ ] Dateigroessen/Modulgrenzen sind vertretbar; keine unkontrollierten Monolithen.
- [ ] Neue Integrationen sind gekapselt und nicht quer im Komponentenbaum verteilt.

**Architektur-Befund:**

---

## Gate 4 - UX, Accessibility und Produktqualitaet

- [ ] UI-Verhalten ist konsistent mit bestehender Interaktionslogik.
- [ ] Semantik und Tastaturbedienbarkeit sind fuer neue/veraenderte Views gegeben.
- [ ] Fokus-States und Touch-Targets sind fuer interaktive Elemente vorhanden.
- [ ] Nutzerkommunikation (Fehler, Hinweise, leere Zustaende) ist klar und brauchbar.
- [ ] Relevante PWA/Offline-Pfade wurden nicht regressiv beeinflusst.

**UX/A11y-Befund:**

---

## Gate 5 - Performance und Stabilitaet

- [ ] Keine offensichtliche Bundle-/Ladezeit-Regression durch neue Aenderungen.
- [ ] Rechenintensive Logik bleibt in passenden Schichten (z. B. Worker/Service).
- [ ] Caching-/Routing-Strategien bleiben konsistent und sinnvoll.
- [ ] Kritische Fehlerquote/Runtime-Risiken sind bewertet.

**Performance-Befund:**

---

## Gate 6 - Dokumentation und Nachvollziehbarkeit

- [ ] `CHANGELOG.md`: Eintraege aus `[Unreleased]` in den Abschnitt der Version verschoben (Datum des Tags), Vergleichslinks angepasst, verbleibende Eintraege behalten; `docs/releases/<version>.md` daraus abgeleitet.
- [ ] Relevante Architektur-/Workflowaenderungen sind dokumentiert.
- [ ] `.notes/meeting_notes.md` wurde bei strategischen Entscheidungen aktualisiert.
- [ ] `PRD.md` wurde angepasst, falls sich Scope oder Produktannahmen geaendert haben.
- [ ] `instructions.md` wurde angepasst, falls operative Normen geaendert wurden.
- [ ] Falls notwendig: `.cursor/rules/*.mdc` wurden erweitert/aktualisiert.
- [ ] UI-String-Aenderungen: EN/DE-Paritaet geprueft (`translationParity.test.ts` / `docs/I18N_MIGRATION.md`).
- [ ] `docs/INDEX.md` und ggf. `docs/SYSTEM_AUDIT_2026-06-02.md` bei Architektur-/Status-Aenderungen aktualisiert.
- [ ] Bei **grossflaechigen Modul-/Architekturaenderungen**: `graphify update .` (oder `pnpm run graphify:update`) ausgefuehrt und bei Bedarf `docs/GRAPHIFY_MCP.md` / `graphify-out/GRAPH_REPORT.md` fuer Reviewer verlinkt.

**Doku-Befund:**

---

## Gate 7 - CI/CD und Release-Freigabe

- [ ] Lint erfolgreich (`--max-warnings 0`; keine Risikoabnahme fuer Warnungen).
- [ ] Typecheck erfolgreich (blockierend in CI).
- [ ] Unit/Integration erfolgreich (`test:ci`; Coverage-Schwellen in `vitest.config.ts`).
- [ ] E2E erfolgreich fuer betroffene Kernpfade (`pnpm run test:e2e`; optional `e2e/a11y.spec.ts` bei UI).
- [ ] Offene Risiken sind transparent benannt und akzeptiert.
- [ ] Rollback-Plan fuer kritische Releases ist definiert.

**CI/CD-Befund:**

---

## Hard-Stop Kriterien (keine Freigabe)

- [ ] Secret-Leak oder Verdacht auf Credential-Exposure.
- [ ] Datenintegritaet nicht nachweisbar (Migration/Retention/Encryption gebrochen).
- [ ] Kritische Tests rot oder nur durch Workaround "gruen".
- [ ] Ungeklaerte High-Risk-Regressions in Kernfluesse.

Wenn einer der Punkte oben zutrifft: **Release stoppen**.

---

## Freigabeentscheidung

- Ergebnis: `GO` / `NO-GO`
- Entscheidung durch:
- Datum/Uhrzeit:
- Rest-Risiken:
- Follow-up Tickets/Tasks:

## Kurzprotokoll (optional)

- Was war besonders gut:
- Was war knapp/risikoreich:
- Was verbessern wir vor dem naechsten Release:
