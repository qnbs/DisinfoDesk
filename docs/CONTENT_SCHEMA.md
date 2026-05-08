# Content Schema — DisinfoDesk

Kanonische Quelle: `apps/web/types/models.ts`. Dieses Dokument fasst die Felder zusammen und beschreibt die Validierungsregeln für Editor + AI-Anreicherung.

## Theory (Schema v2)

Ab Phase 1 wird das `Theory`-Interface additiv erweitert. **Alle neuen Felder sind optional** — bestehende Einträge bleiben gültig (`schemaVersion: 1`).

### Bestehende Felder (v1, unverändert)

| Feld | Typ | Pflicht | Notiz |
|---|---|---|---|
| `id` | `string` | ✅ | Eindeutig pro Sprache. Konvention: `t<n>` für statisch, `user-<uuid>` für User-Created. |
| `title` | `string` | ✅ | Sprachspezifisch. |
| `shortDescription` | `string` | ✅ | Ziel: 150–300 Zeichen. |
| `category` | `string` | ✅ | Wert eines `Category`-Enum-Members (`HISTORICAL`, `MODERN_MYTHS`, `PSEUDOSCIENCE`, `GEOPOLITICS`, `HEALTH`, `ESOTERIC`). |
| `dangerLevel` | `string` | ✅ | Wert eines `DangerLevel`-Enum-Members. **Repräsentiert Verbreitung/Reichweite**, nicht individuellen Schaden. |
| `popularity` | `number` | ✅ | 0–100. |
| `originYear` | `string?` | — | Frei (Jahreszahl oder Periodenangabe wie "1990er"). |
| `tags` | `string[]` | ✅ | Empfehlung: 4–10 Tags. |
| `imageUrl` | `string?` | — | Wird durch `data/enriched.ts` aus dem Art-Engine generiert; kein manuelles Setzen nötig. |
| `videoUrl` | `string?` | — | Selten genutzt. |
| `relatedIds` | `string[]?` | — | **Deprecated ab v5-Migration** — wird zu `relatedTheories` migriert. Bleibt für Lesekompatibilität. |
| `isUserCreated` | `boolean?` | — | Markiert User-Einträge; `syncStaticData` schützt sie. |
| `lastEdited` | `number?` | — | Unix ms; nur User-Created. |

### Neue Felder (v2, optional)

| Feld | Typ | Notiz |
|---|---|---|
| `schemaVersion` | `1 \| 2` | `2` markiert vollständig angereicherte Einträge. |
| `lastUpdated` | `number` | Unix ms — letzte inhaltliche Verifizierung (≠ `lastEdited`, das nur Editor-Saves trackt). |
| `references` | `TheorySource[]` | Strukturierte Fact-Check-Quellen mit `verificationStatus`. **Heißt absichtlich `references`, nicht `sources`** — `sources: SourceItem[]` existiert bereits auf `TheoryDetail` (AI-Output, andere Form) und muss kollisionsfrei bleiben. |
| `harmLevel` | `'NEGLIGIBLE' \| 'INDIVIDUAL' \| 'COMMUNITY' \| 'DEMOCRATIC' \| 'EXISTENTIAL'` | Orthogonal zu `dangerLevel`. Bigfoot: `dangerLevel: HIGH` + `harmLevel: NEGLIGIBLE`. Adrenochrome: `dangerLevel: MEDIUM` + `harmLevel: COMMUNITY` (Stochastic Targeting). |
| `difficulty` | `'BEGINNER' \| 'INTERMEDIATE' \| 'ADVANCED' \| 'EXPERT'` | Lese-/Verständnis-Niveau. |
| `factCheckNoteDe` / `factCheckNoteEn` | `string` | Kompakter Fakten-Check (1–3 Sätze). Pattern aus `Author`/`MediaItem` übernommen. |
| `whyItSpreadsDe` / `whyItSpreadsEn` | `string` | Psychologische/soziale Mechanik. |
| `counterArgumentsDe` / `counterArgumentsEn` | `string[]` | Empfehlung: 2–4 Punkte pro Sprache, evidenzbasiert. |
| `relatedTheories` | `RelatedTheoryLink[]` | Gewichtete, typisierte Cross-References. Ersetzt langfristig `relatedIds`. |
| `linkedAuthorIds` | `string[]` | Bidirektional zu Author-Datensätzen. |
| `linkedMediaIds` | `string[]` | Bidirektional zu MediaItem-Datensätzen. |

### Sub-Typen

```typescript
interface TheorySource {
  url: string;
  titleDe: string;
  titleEn: string;
  publisher?: string;
  publishedYear?: number;
  verificationStatus: 'VERIFIED' | 'CONTESTED' | 'DEBUNKED' | 'PRIMARY' | 'ARCHIVED';
  archiveUrl?: string;          // Wayback-Machine-Link für Linkrot-Schutz
}

interface RelatedTheoryLink {
  id: string;
  relation: 'PARENT' | 'CHILD' | 'SIBLING' | 'CONTRADICTS' | 'EVOLVED_FROM';
  weight: number;                // 0–100; UI sortiert desc
}
```

### Beispiel-Eintrag (v2)

```typescript
{
  id: 't5',
  title: 'New World Order (NWO)',
  shortDescription: 'Ur-Narrativ globalistischer Verschwörung …',
  category: Category.GEOPOLITICS,
  dangerLevel: DangerLevel.HIGH,
  popularity: 87,
  originYear: '1990er',
  tags: ['Elite', 'Globalisierung', 'Kontrolle', 'UN', 'Bilderberg'],
  schemaVersion: 2,
  lastUpdated: 1714780800000,
  harmLevel: 'DEMOCRATIC',
  difficulty: 'INTERMEDIATE',
  factCheckNoteDe: 'Keine empirische Basis für eine kohärente "Eine-Welt-Regierung". …',
  factCheckNoteEn: 'No empirical basis for a coherent "One-World-Government". …',
  whyItSpreadsDe: 'Bietet eine simple Master-Erzählung für komplexe globale Prozesse …',
  whyItSpreadsEn: 'Provides a simple master narrative for complex global processes …',
  counterArgumentsDe: [
    'Supranationale Institutionen wie die UN haben kein Mandat, Mitgliedsstaaten zu zwingen.',
    'Die behauptete Elite ist heterogen (WEF ≠ Bilderberg ≠ G20) und konkurriert nicht selten.',
    'Whistleblower-Berichte (Pandora Papers, Wikileaks) hätten ein zentrales Steuerungssystem längst aufgedeckt.',
  ],
  counterArgumentsEn: [ /* … */ ],
  relatedTheories: [
    { id: 't20', relation: 'EVOLVED_FROM', weight: 80 },  // QAnon
    { id: 't35', relation: 'SIBLING', weight: 70 },       // Great Reset
  ],
  linkedAuthorIds: ['author-icke', 'author-jones'],
  references: [
    {
      url: 'https://www.bpb.de/.../neue-weltordnung',
      titleDe: 'BpB: Neue Weltordnung als Verschwörungserzählung',
      titleEn: 'BpB: New World Order as a Conspiracy Narrative',
      publisher: 'Bundeszentrale für politische Bildung',
      publishedYear: 2022,
      verificationStatus: 'VERIFIED',
    },
  ],
}
```

## Validierung

Phase 1 ergänzt eine Zod-Schema-Definition in `apps/web/services/aiValidationSchemas.ts` (`TheoryV2Schema`). Sie wird genutzt von:

1. **`TheoryEditor`** beim Save (Field-Level Errors).
2. **AI-Anreicherungs-Skript** in Phase 2 (`scripts/enrich-theories.mjs`) — Zod parsiert AI-Output und verwirft halluzinierte Strukturen.
3. **Shape-Tests** in `__tests__/data/contentShape.test.ts` (Phase 2) — iterieren über alle Einträge in `data/*.ts` und parsen mit `safeParse`; failed bei Schema-Verletzung.

## Migration v4 → v5

`apps/web/store/migrations/v5.ts` (Phase 1):

- Setzt `schemaVersion: 1` auf jedem Eintrag, der noch keine hat.
- Mappt `relatedIds: string[]` auf `relatedTheories: RelatedTheoryLink[]` mit `relation: 'SIBLING'` und `weight: 50` (neutraler Default; Phase 2 verfeinert manuell + AI-assistiert).
- Setzt `lastUpdated = Date.now()` als Migrations-Stempel (überschreibbar bei nächster Verifizierung).
- **Keine** AI-Anreicherung — die läuft offline.

`relatedIds` wird **nicht entfernt**, sondern bleibt für Lesekompatibilität in legacy Code-Pfaden, bis Phase 3 alle UIs auf `relatedTheories` umgestellt hat.
