#!/usr/bin/env node
/**
 * scripts/audit-content.mjs
 *
 * Generates the auto-section of docs/CONTENT_AUDIT.md from apps/web/data/*.ts.
 * Pure regex parsing — no TS transpiler needed. Run with: `node scripts/audit-content.mjs`.
 *
 * Source of truth:
 *   - apps/web/data/{historical,modern_myths,pseudoscience,geopolitics,esoteric,health}.ts (theories)
 *   - apps/web/data/authors.ts
 *   - apps/web/data/media.ts
 *
 * Writes between the markers:
 *   <!-- AUTO-GENERATED:START -->
 *   <!-- AUTO-GENERATED:END -->
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const dataDir = resolve(repoRoot, 'apps/web/data');
const auditPath = resolve(repoRoot, 'docs/CONTENT_AUDIT.md');

const THEORY_FILES = [
  { file: 'historical.ts', enumKey: 'HISTORICAL', label: 'Historische Verschwörungen' },
  { file: 'modern_myths.ts', enumKey: 'MODERN_MYTHS', label: 'Moderne Mythen & Urban Legends' },
  { file: 'pseudoscience.ts', enumKey: 'PSEUDOSCIENCE', label: 'Wissenschaftliche Pseudotheorien' },
  { file: 'geopolitics.ts', enumKey: 'GEOPOLITICS', label: 'Geopolitische Verschwörungen' },
  { file: 'health.ts', enumKey: 'HEALTH', label: 'Gesundheit & Medizin' },
  { file: 'esoteric.ts', enumKey: 'ESOTERIC', label: 'Esoterik & Grenzwissen' },
];

/**
 * Extract the entries of a const array `<NAME>: Theory[] = [ ... ]` from a TypeScript file.
 * Returns an array of raw `{ ... }` blocks (still as strings).
 */
function extractEntryBlocks(source, arrayName) {
  // Match `<arrayName>: <Type>[] = [` for any element type (Theory, Author, MediaItem, …).
  const headerRe = new RegExp(`${arrayName}\\s*:\\s*[A-Za-z_]+\\[\\]\\s*=\\s*\\[`);
  const m = headerRe.exec(source);
  if (!m) return [];
  let i = m.index + m[0].length;
  const blocks = [];
  let depth = 0;
  let entryStart = -1;
  let inString = null;
  while (i < source.length) {
    const ch = source[i];
    const prev = source[i - 1];
    if (inString) {
      if (ch === inString && prev !== '\\') inString = null;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch;
    } else if (ch === '{') {
      if (depth === 0) entryStart = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && entryStart !== -1) {
        blocks.push(source.slice(entryStart, i + 1));
        entryStart = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
    i++;
  }
  return blocks;
}

function parseEntry(block) {
  const grab = (key) => {
    const m = block.match(new RegExp(`${key}:\\s*['\"\`]([^'\"\`]*)['\"\`]`));
    return m ? m[1] : null;
  };
  const grabNum = (key) => {
    const m = block.match(new RegExp(`${key}:\\s*(\\d+)`));
    return m ? parseInt(m[1], 10) : null;
  };
  const grabArrayLen = (key) => {
    const m = block.match(new RegExp(`${key}:\\s*\\[([\\s\\S]*?)\\]`));
    if (!m) return 0;
    const inner = m[1].trim();
    if (!inner) return 0;
    return (inner.match(/['\"\`][^'\"\`]*['\"\`]/g) || []).length;
  };
  const grabEnum = (key) => {
    const m = block.match(new RegExp(`${key}:\\s*([A-Z][A-Za-z]*)\\.([A-Z_]+)`));
    return m ? m[2] : null;
  };
  const grabSchemaVersion = () => {
    const m = block.match(/schemaVersion:\s*(\d+)/);
    return m ? parseInt(m[1], 10) : 1;
  };
  const has = (key) => new RegExp(`${key}:`).test(block);

  return {
    id: grab('id'),
    title: grab('title'),
    category: grabEnum('category'),
    dangerLevel: grabEnum('dangerLevel'),
    popularity: grabNum('popularity'),
    originYear: grab('originYear'),
    tagsLen: grabArrayLen('tags'),
    relatedIdsLen: grabArrayLen('relatedIds'),
    relatedTheoriesLen: (block.match(/relatedTheories:\s*\[([\s\S]*?)\]/) ? (block.match(/\{[^{}]*id:\s*['"`][^'"`]+['"`][^{}]*\}/g) || []).length : 0),
    shortDescriptionLen: (() => {
      const m = block.match(/shortDescription:\s*['"`]([\s\S]*?)['"`]\s*,/);
      return m ? m[1].length : 0;
    })(),
    schemaVersion: grabSchemaVersion(),
    hasSources: has('references'),
    hasFactCheckNote: has('factCheckNoteDe') || has('factCheckNoteEn'),
    hasCounterArgs: has('counterArgumentsDe') || has('counterArgumentsEn'),
  };
}

function qualityScore(e) {
  let s = 1;
  if ((e.tagsLen || 0) >= 3) s += 2;
  if ((e.relatedIdsLen || 0) > 0 || (e.relatedTheoriesLen || 0) > 0) s += 2;
  if ((e.shortDescriptionLen || 0) >= 120) s += 2;
  if (e.originYear) s += 1;
  if ((e.popularity || 0) > 0) s += 1;
  if (e.schemaVersion >= 2) s += 1;
  return Math.min(s, 10);
}

async function readSafe(path) {
  if (!existsSync(path)) return null;
  return readFile(path, 'utf8');
}

async function loadCategoryEntries() {
  const all = [];
  const perCat = {};
  for (const { file, enumKey, label } of THEORY_FILES) {
    const path = resolve(dataDir, file);
    const src = await readSafe(path);
    if (!src) {
      perCat[enumKey] = { label, file, count: 0, entries: [], status: 'MISSING' };
      continue;
    }
    const arrayName = file.replace('.ts', '').toUpperCase() + '_THEORIES_DE';
    const blocks = extractEntryBlocks(src, arrayName);
    const entries = blocks.map(parseEntry);
    for (const e of entries) e._sourceFile = file;
    perCat[enumKey] = { label, file, count: entries.length, entries, status: 'OK' };
    all.push(...entries);
  }
  return { all, perCat };
}

async function countAuthors() {
  // authors.ts splits the seed data across RAW_AUTHORS_DATA + EXPANDED_AUTHORS_DATA.
  const src = await readSafe(resolve(dataDir, 'authors.ts'));
  if (!src) return 0;
  const a = extractEntryBlocks(src, 'RAW_AUTHORS_DATA').length;
  const b = extractEntryBlocks(src, 'EXPANDED_AUTHORS_DATA').length;
  return a + b;
}

async function countMedia() {
  // media.ts uses RAW_MEDIA_ITEMS as the source; MEDIA_ITEMS is just a `.map()` over it.
  const src = await readSafe(resolve(dataDir, 'media.ts'));
  if (!src) return 0;
  return extractEntryBlocks(src, 'RAW_MEDIA_ITEMS').length;
}

/** Escape dynamic cell content for Markdown pipe tables (backslash, pipe, newlines). */
function escapeMarkdownTableCell(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r\n|\r|\n/g, ' ');
}

function fmtTable(headers, rows) {
  const esc = escapeMarkdownTableCell;
  const sep = headers.map(() => '---').join(' | ');
  const head = headers.map(esc).join(' | ');
  const bodyRows = rows.map((r) => `| ${r.map(esc).join(' | ')} |`).join('\n');
  return `| ${head} |\n| ${sep} |\n${bodyRows}`;
}

function buildAutoSection({ all, perCat, authorCount, mediaCount }) {
  const totalTheories = all.length;
  const v2Count = all.filter((e) => (e.schemaVersion || 1) >= 2).length;
  const v2Pct = totalTheories ? Math.round((v2Count / totalTheories) * 100) : 0;
  const withSources = all.filter((e) => e.hasSources).length;
  const withFactCheck = all.filter((e) => e.hasFactCheckNote).length;
  const withCounter = all.filter((e) => e.hasCounterArgs).length;

  const catRows = Object.values(perCat).map((c) => [
    c.label,
    `\`${c.file}\``,
    c.status === 'MISSING' ? '_missing file_' : String(c.count),
    c.entries.length
      ? Math.round(c.entries.reduce((s, e) => s + qualityScore(e), 0) / c.entries.length * 10) / 10
      : '—',
  ]);

  const lowQuality = all
    .map((e) => ({ ...e, score: qualityScore(e) }))
    .filter((e) => e.score < 5)
    .sort((a, b) => a.score - b.score);

  const lowQualityTable = lowQuality.length
    ? fmtTable(
        ['ID', 'Titel', 'Kategorie', 'Score', 'Datei'],
        lowQuality.map((e) => [
          `\`${e.id || '?'}\``,
          (e.title || '?').slice(0, 60),
          e.category || '?',
          String(e.score),
          `\`${e._sourceFile}\``,
        ]),
      )
    : '_Keine Einträge mit Quality-Score < 5._';

  const generatedAt = new Date().toISOString();

  return [
    `_Generiert: ${generatedAt} via \`node scripts/audit-content.mjs\`. Diese Sektion ist Maschinen-überschrieben — keine manuellen Änderungen._`,
    '',
    '### Top-Line Inventar',
    '',
    fmtTable(
      ['Entität', 'Anzahl'],
      [
        ['Theorien (gesamt)', String(totalTheories)],
        ['Theorien auf schemaVersion ≥ 2', `${v2Count} (${v2Pct}%)`],
        ['Theorien mit `references`', String(withSources)],
        ['Theorien mit `factCheckNoteDe/En`', String(withFactCheck)],
        ['Theorien mit `counterArgumentsDe/En`', String(withCounter)],
        ['Authors', String(authorCount)],
        ['Media-Items', String(mediaCount)],
      ],
    ),
    '',
    '### Coverage je Kategorie',
    '',
    fmtTable(['Kategorie', 'Datei', 'Anzahl', 'Ø Quality-Score'], catRows),
    '',
    '### Quality-Score-Heuristik',
    '',
    'Score 1–10 pro Theorie. Punkte: tags ≥ 3 (+2), relatedIds/relatedTheories > 0 (+2), shortDescription ≥ 120 Zeichen (+2), originYear gesetzt (+1), popularity > 0 (+1), schemaVersion ≥ 2 (+1). Min 1.',
    '',
    '### Einträge mit Quality-Score < 5 (Phase-2-Backlog)',
    '',
    lowQualityTable,
  ].join('\n');
}

async function main() {
  const { all, perCat } = await loadCategoryEntries();
  const authorCount = await countAuthors();
  const mediaCount = await countMedia();

  const auto = buildAutoSection({ all, perCat, authorCount, mediaCount });

  const existing = (await readSafe(auditPath)) || '';
  const startMarker = '<!-- AUTO-GENERATED:START -->';
  const endMarker = '<!-- AUTO-GENERATED:END -->';

  let next;
  if (existing.includes(startMarker) && existing.includes(endMarker)) {
    next = existing.replace(
      new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`),
      `${startMarker}\n${auto}\n${endMarker}`,
    );
  } else {
    console.error(
      `[audit-content] ${auditPath} fehlt oder hat keine Marker. Erstelle es zuerst manuell mit ${startMarker} … ${endMarker}.`,
    );
    process.exit(1);
  }

  await writeFile(auditPath, next, 'utf8');
  console.log(
    `[audit-content] OK — ${all.length} Theorien, ${authorCount} Authors, ${mediaCount} Media → ${auditPath}`,
  );
}

main().catch((err) => {
  console.error('[audit-content] Fehler:', err);
  process.exit(1);
});
