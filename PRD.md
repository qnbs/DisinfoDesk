# PRD - DisinfoDesk

## 1. Produktuebersicht

DisinfoDesk ist eine offline-first PWA zur Analyse von Desinformation, Verschwoerungsnarrativen und Medienquellen mit AI-gestuetzten Workflows.  
Das Produkt kombiniert Recherche, Debunking, Fact-Checking, Wissensstrukturierung und didaktische Aufbereitung.

## 2. Vision

Nutzer sollen manipulative Inhalte schneller erkennen, einordnen und sachlich widerlegen koennen, ohne ihre sensiblen Daten aus der Hand zu geben.

## 3. Ziele (Business + Product)

- Vertrauenswuerdige, nachvollziehbare Analyseprozesse bereitstellen.
- Lokale Datensouveraenitaet standardmaessig sicherstellen.
- AI-Unterstuetzung nutzen, ohne unkontrollierte Halluzinationen in Entscheidungen zu uebernehmen.
- Performance und Zuverlaessigkeit auch bei schwacher oder fehlender Konnektivitaet hoch halten.

## 4. Nicht-Ziele

- Kein soziales Netzwerk und keine virale Content-Plattform.
- Keine serverseitige Profilbildung oder Tracking-Infrastruktur.
- Kein vollautomatisches "Truth Scoring" ohne transparente Herleitung.

## 5. Zielgruppen

- Medienkompetenz-Trainer, Journalisten, Researchers, Bildungskontexte.
- Kritisch denkende Endnutzer mit Bedarf an strukturierter Quellenpruefung.
- Teams, die lokal/sicher mit sensiblen Analyseinhalten arbeiten muessen.

## 6. Kernprobleme

- Hohe Informationslast bei uneinheitlicher Quellenqualitaet.
- Schwierigkeit, Narrative, Akteure und Verbreitungsmechanismen zu verbinden.
- Geringe Transparenz vieler AI-Antworten ohne sauber dokumentierten Kontext.

## 7. Wertversprechen

- Strukturierte Analyse statt reinem Prompting.
- Security by default (verschluesselte lokale Speicherung).
- Deterministische Workflows fuer wiederholbare Ergebnisse.
- Bilinguale, didaktisch nutzbare Ausgabeformate.

## 8. Funktionale Anforderungen

### 8.1 Theorie- und Narrativ-Analyse

- Theorien erfassen, kategorisieren, durchsuchen, vergleichen.
- Risiko-/Schadenspotenzial und Verbreitungsdynamik abbilden.
- Quellenreferenzen und Gegenargumente explizit fuehren.

### 8.2 AI-Interaktion

- Multi-Provider-Support mit klaren Fallback-Pfaden.
- Streaming-Antworten und nachvollziehbare Prompt-Kontrolle.
- Validierung von AI-Ausgaben vor Persistenz oder Weiterverarbeitung.

### 8.3 Fact-Check Workflow

- Schrittweiser Wizard mit Evidenzstruktur.
- Exportfaehige Reports (z. B. PDF) fuer Kommunikation und Archivierung.

### 8.4 Datenverwaltung

- Lokale Vault mit Verschluesselung, Integritaetschecks und TTL/Retention.
- Sicheres Schluesselmanagement ohne Hardcoded Secrets.

### 8.5 UX und Accessibility

- Responsive, mobile-first, tastaturbedienbar, klare Focus-States.
- Konsistente UI-Semantik und nachvollziehbare Interaktionsmuster.

## 9. Nicht-funktionale Anforderungen

### 9.1 Sicherheit

- Keine Secrets im Quellcode, Logs oder ungesicherten Speicherorten.
- Sensible Daten nur verschluesselt speichern.
- Striktes Error-Handling ohne Datenlecks.

### 9.2 Performance

- Schneller First Interaction auf durchschnittlicher Consumer-Hardware.
- Lazy Loading, Chunking und Worker-Nutzung fuer rechenintensive Aufgaben.

### 9.3 Zuverlaessigkeit

- Deterministische Tests (Unit/Integration/E2E).
- Build- und Test-Pipeline darf nicht durch Testdeaktivierung "gruen" gemacht werden.

### 9.4 Wartbarkeit

- Modulare Architektur mit KISS/DRY.
- Dateigroessen im Zielkorridor (200-700 Zeilen, falls sinnvoll aufteilbar).

## 10. Architekturrahmen (High-Level)

- Frontend-First SPA (React + TypeScript + Vite).
- Store-gesteuerte State-Orchestrierung (Redux Toolkit + RTK Query).
- Service-Layer fuer externe Integrationen und Persistenz.
- PWA-Layer fuer Offline- und Caching-Strategien.
- Optionaler Desktop-Wrapper via Tauri.
- Optional (Entwicklung, keine Laufzeit-Abhaengigkeit): **Graphify**-Wissensgraph unter `graphify-out/` inkl. **Cursor-MCP** — Kanon: `docs/GRAPHIFY_MCP.md`.

## 11. Erfolgsmessung (KPIs)

- Test-Stabilitaet: Flaky-Rate < 2%.
- Build Success Rate (main): > 98%.
- Mean Time to Resolve kritische Fehler: < 48h.
- UX-Baseline: Core Accessibility Checks ohne kritische Verstoesse.
- Performance-Baseline: stabile Ladezeiten und keine regressiven Spitzen bei Bundle-Groesse.

## 12. Risiken und Gegenmassnahmen

- **AI-Halluzinationen:** Antwortvalidierung + Disclaimer + Quellenpflicht.
- **Komplexitaetsanstieg:** Strikte Regel-Governance und Modulgrenzen.
- **Security-Regression:** Security-Rules + regelmaessige Review-Gates.
- **Dokumentationsdrift:** fixe Review-Termine fuer PRD und instructions.

## 13. Release- und Qualitaetskriterien

- Lint, Typecheck, Unit/Integration, E2E erfolgreich oder mit expliziter Risikoabnahme.
- Keine offenen Blocker in Security oder Datenintegritaet.
- Dokumentations-Update fuer relevante Architektur- oder Workflowaenderungen.

## 14. Abhaengigkeiten

- AI-Provider-Verfuegbarkeit und API-Vertragsstabilitaet.
- Browser-APIs (IndexedDB, WebCrypto, Service Worker) auf Zielplattformen.
- CI/CD-Stabilitaet und Toolchain-Kompatibilitaet.

## 15. Change Management

- Jede groessere Architekturentscheidung im `.notes/meeting_notes.md` dokumentieren.
- Bei Scope-Aenderung: PRD aktualisieren, danach erst Implementierung starten.
