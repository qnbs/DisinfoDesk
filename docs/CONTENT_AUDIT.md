# Content Audit — DisinfoDesk

**Zweck:** Faktenbasierte Bestandsaufnahme der Content-Schicht (Theorien, Authors, Media). Die Tabellen sind maschinengeneriert über `node scripts/audit-content.mjs`. Dieses Dokument ist die Single Source of Truth für inhaltliche Backlog-Entscheidungen.

> Konzeptionelle Ergänzung in `docs/CONTENT_SCHEMA.md` (Schemafelder, Validierung).
> Strategie/Outlook in `docs/CONTENT_STRATEGY.md` (folgt in Phase 5).

## Struktur

- **6 Theorie-Kategorien** im `Category`-Enum (`apps/web/types/models.ts:19-26`): HISTORICAL, MODERN_MYTHS, PSEUDOSCIENCE, GEOPOLITICS, HEALTH, ESOTERIC.
- **Loader-Topologie:** `data/<category>.ts` → `data/index.ts` (Aggregation) → `data/enriched.ts` (Art-URLs) → `constants.ts` (Re-Export als `THEORIES_*_FULL`) → `theoriesSlice` initial state.
- **HEALTH** war bis zur Erstellung dieses Audits im Enum deklariert, aber ohne data-Datei. Phase 2a befüllt sie.

## Auto-generierte Inventar-Tabellen

<!-- AUTO-GENERATED:START -->
_Generiert: 2026-05-07T03:07:50.016Z via `node scripts/audit-content.mjs`. Diese Sektion ist Maschinen-überschrieben — keine manuellen Änderungen._

### Top-Line Inventar

| Entität | Anzahl |
| --- | --- |
| Theorien (gesamt) | 76 |
| Theorien auf schemaVersion ≥ 2 | 0 (0%) |
| Theorien mit `references` | 0 |
| Theorien mit `factCheckNoteDe/En` | 0 |
| Theorien mit `counterArgumentsDe/En` | 0 |
| Authors | 70 |
| Media-Items | 21 |

### Coverage je Kategorie

| Kategorie | Datei | Anzahl | Ø Quality-Score |
| --- | --- | --- | --- |
| Historische Verschwörungen | `historical.ts` | 13 | 9 |
| Moderne Mythen & Urban Legends | `modern_myths.ts` | 19 | 9 |
| Wissenschaftliche Pseudotheorien | `pseudoscience.ts` | 13 | 9 |
| Geopolitische Verschwörungen | `geopolitics.ts` | 15 | 8.9 |
| Gesundheit & Medizin | `health.ts` | _missing file_ | — |
| Esoterik & Grenzwissen | `esoteric.ts` | 16 | 9 |

### Quality-Score-Heuristik

Score 1–10 pro Theorie. Punkte: tags ≥ 3 (+2), relatedIds/relatedTheories > 0 (+2), shortDescription ≥ 120 Zeichen (+2), originYear gesetzt (+1), popularity > 0 (+1), schemaVersion ≥ 2 (+1). Min 1.

### Einträge mit Quality-Score < 5 (Phase-2-Backlog)

_Keine Einträge mit Quality-Score < 5._
<!-- AUTO-GENERATED:END -->

## Manuelle Kommentare zum Audit

### Asymmetrie zwischen Theory und Author/Media

| Aspekt | Theory (heute) | Author | MediaItem |
|---|---|---|---|
| Bilinguale Bio/Description | nur shortDescription (sprachgetrennt via parallele DE/EN-Arrays) | bioDe + bioEn | descriptionDe + descriptionEn |
| Fact-Check-Notiz | _fehlt_ | factCheckNoteDe/En ✅ | factCheckNoteDe/En ✅ |
| Why-it-spreads | _fehlt_ | whyItSpreadsDe/En ✅ | whyItSpreadsDe/En ✅ |
| Disclaimer | _fehlt_ | disclaimerDe/En ✅ | disclaimerDe/En ✅ |
| Sources (strukturiert) | _fehlt_ (`SourceItem` nur auf `TheoryDetail`) | `sources: string[]` + `debunkingTimeline` | _nur sourceUrl (singulär)_ |
| Verifikations-Status | _fehlt_ | _fehlt_ | factCheckVerdict ✅ |
| Schaden / Komplexität | _dangerLevel_ (überlädt Verbreitung + Schaden) | _influenceLevel_ | complexity ✅ |
| Schema-Version | _fehlt_ | _fehlt_ | _fehlt_ |

Phase 1 schließt diese Lücke gezielt für `Theory` (Schema-Erweiterung in `types/models.ts`). Author und Media bleiben unverändert.

### Verteilungs-Verzerrung

ESOTERIC hat aktuell mehr Einträge als jede andere Kategorie, während HEALTH leer ist. In der realen 2024–2026-Disinformations-Landschaft ist das umgekehrt: Health-Disinfo (Pandemie, Impfungen, Long-Covid, Krebs-Mythen) ist die meistverbreitete und schädlichste Klasse, während Esoterik mehrheitlich harmlos ist. Phase 2a korrigiert das mit ~25 HEALTH-Einträgen.

### `relatedIds` Cross-Category-Coverage

Spot-Check (`geopolitics.ts`): t5 (NWO) hat 12 relatedIds, t7 (QAnon) 9, t9 (Großer Austausch) 6. Sample: alle gefundenen relatedIds zeigen auf andere Geopolitics-Einträge — **echte Cross-Category-Verbindungen sind selten**. Phase 1 führt typisierte `relatedTheories[]` mit `relation: PARENT|CHILD|SIBLING|CONTRADICTS|EVOLVED_FROM` ein, sodass Phase 2 systematisch Cross-Category-Links setzen kann (z.B. NWO → Great Reset = SIBLING; QAnon → Pizzagate = EVOLVED_FROM).

### Längen-Konsistenz von `shortDescription`

Per Auto-Tabelle ablesbar (Score-Heuristik bestraft < 120 Zeichen). Manuelle Stichprobe zeigt: GEOPOLITICS ist konsistent (180–300 Zeichen), MODERN_MYTHS streut stärker (60–280). Phase 2 normalisiert auf 150–300 Zeichen.

### Bilinguale Konsistenz

Jede Kategorie-Datei exportiert `<NAME>_THEORIES_DE` + `<NAME>_THEORIES_EN`. Die Arrays sollen index-parallel sein (gleiche IDs in gleicher Reihenfolge). Diese Invariante ist nicht testgeprüft — Phase 2 ergänzt einen Shape-Test in `__tests__/data/biLingualCoverage.test.ts`.

## Wie aktualisieren

```bash
node scripts/audit-content.mjs
```

Schreibt die Tabellen zwischen den Markern neu. CI kann das Skript optional als Drift-Detector laufen lassen (Diff = Änderung).
