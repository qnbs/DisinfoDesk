import type { TFunction } from 'i18next';
import {
  BookMarked,
  Compass,
  Cpu,
  FlaskConical,
  GitBranch,
  History,
  Layers,
  Network,
  Orbit,
  Scale,
  ScrollText,
  Telescope,
  type LucideIcon,
} from 'lucide-react';

/**
 * Curated thematic domains for mature fictional Generator targets (#372, #371).
 * Every selectable premise represents an invented research artifact or mythological motif —
 * never allegations about actual people, communities, or real institutions.
 */
export const SATIRE_SUBJECT_GROUPS = [
  'ARCHAEOLOGY',
  'COSMOLOGY',
  'EPISTEMOLOGY',
  'INFO_ECOLOGY',
  'ESOTERICISM',
  'INFRASTRUCTURE',
] as const;

export type SatireSubjectGroupId = (typeof SATIRE_SUBJECT_GROUPS)[number];

export interface SatireSubjectMeta {
  readonly id: SatireSubjectId;
  readonly group: SatireSubjectGroupId;
  readonly icon: LucideIcon;
}

export const SATIRE_SUBJECT_META = [
  { id: 'STRATIGRAPHY', group: 'ARCHAEOLOGY', icon: Layers },
  { id: 'PALIMPSEST', group: 'ARCHAEOLOGY', icon: ScrollText },
  { id: 'ORBITAL_ARCHIVE', group: 'COSMOLOGY', icon: Orbit },
  { id: 'OBSERVATORY_LOG', group: 'COSMOLOGY', icon: Telescope },
  { id: 'CHRONOLOGY_GAP', group: 'EPISTEMOLOGY', icon: History },
  { id: 'LAB_NOTEBOOK', group: 'EPISTEMOLOGY', icon: FlaskConical },
  { id: 'SYNTHETIC_INDEX', group: 'INFO_ECOLOGY', icon: BookMarked },
  { id: 'ALGO_TAXONOMY', group: 'INFO_ECOLOGY', icon: Cpu },
  { id: 'COSMOGRAPHY', group: 'ESOTERICISM', icon: Compass },
  { id: 'RITUAL_CIPHER', group: 'ESOTERICISM', icon: GitBranch },
  { id: 'PHANTOM_INSTITUTE', group: 'INFRASTRUCTURE', icon: Scale },
  { id: 'GRID_ANOMALY', group: 'INFRASTRUCTURE', icon: Network },
] as const;

export type SatireSubjectId = (typeof SATIRE_SUBJECT_META)[number]['id'];

/** Legacy subject IDs retained for read-only compatibility with historical Vault/persisted records (#372). */
export const LEGACY_SATIRE_SUBJECT_IDS = [
  'CATS',
  'INTERNET',
  'FOOD',
  'CLOUDS',
  'OFFICE',
  'SOCKS',
  'MATH',
  'TIME',
] as const;

export type LegacySatireSubjectId = (typeof LEGACY_SATIRE_SUBJECT_IDS)[number];

export const DEFAULT_SATIRE_SUBJECT: SatireSubjectId = 'ORBITAL_ARCHIVE';

/**
 * Narrative archetypes (#372): preserves the four established archetypes (ANCIENT, CYBER, GOV, BIO)
 * and expands with four distinct rhetorical frames (COSMIC, PSEUDOSCIENCE, CHRONOLOGY, EPISTEMIC).
 */
export const SATIRE_ARCHETYPE_IDS = [
  'ANCIENT',
  'CYBER',
  'GOV',
  'BIO',
  'COSMIC',
  'PSEUDOSCIENCE',
  'CHRONOLOGY',
  'EPISTEMIC',
] as const;

export type SatireArchetypeId = (typeof SATIRE_ARCHETYPE_IDS)[number];

export const DEFAULT_SATIRE_ARCHETYPE: SatireArchetypeId = 'CYBER';

const ACTIVE_SUBJECT_SET = new Set<string>(SATIRE_SUBJECT_META.map((item) => item.id));
const LEGACY_SUBJECT_SET = new Set<string>(LEGACY_SATIRE_SUBJECT_IDS);
const ARCHETYPE_SET = new Set<string>(SATIRE_ARCHETYPE_IDS);

export function isActiveSubjectId(value: string): value is SatireSubjectId {
  return ACTIVE_SUBJECT_SET.has(value);
}

export function isLegacySubjectId(value: string): value is LegacySatireSubjectId {
  return LEGACY_SUBJECT_SET.has(value);
}

export function isKnownArchetype(value: string): value is SatireArchetypeId {
  return ARCHETYPE_SET.has(value);
}

/** Resolves any active or legacy subject ID to its localized label without destructive migration (#372). */
export function resolveSatireSubjectLabel(id: string, t: TFunction): string {
  if (isActiveSubjectId(id)) return t(`satire.subjects.${id}.label`);
  if (isLegacySubjectId(id)) return t(`satire.legacySubjects.${id}`);
  return id;
}

/** Resolves the fictional premise for active subjects; returns null for legacy or custom IDs. */
export function resolveSatireSubjectPremise(id: string, t: TFunction): string | null {
  return isActiveSubjectId(id) ? t(`satire.subjects.${id}.premise`) : null;
}

/** Resolves any known archetype ID to its localized label, falling back cleanly for unknown values. */
export function resolveSatireArchetypeLabel(id: string, t: TFunction): string {
  return isKnownArchetype(id) ? t(`satire.archetypes.${id}.label`) : id;
}

/** Transparent, deterministic surface-cue IDs observed directly in displayed artifact text (#372). */
export type ObservedTextSignalId =
  | 'ALL_CAPS_URGENCY'
  | 'EXCLAMATION_PRESSURE'
  | 'INSIDER_SECRECY'
  | 'RHETORICAL_QUESTIONING'
  | 'TRANSCRIPT_DIALOGUE';

const ALL_CAPS_WORD_PATTERN = /\b[A-ZÄÖÜ]{4,}\b/g;
const INSIDER_SECRECY_PATTERN =
  /\b(memo|classified|redacted|internal|eyes only|cover-up|suppressed|restricted|vermerk|dienstgebrauch|geschwärzt|streng geheim|vertusch|unterdrückt|verschweig\w*)\b/i;
const TRANSCRIPT_DIALOGUE_PATTERN = /\[(?:HOST|CALLER|MODERATION|ANRUFER)[^\]]*\]/i;

/**
 * Rule-based surface observation of the actually displayed text (#372).
 * Separated from selected-parameter explanations so users can distinguish what the text
 * literally exhibits from what the selected controls imply.
 */
export function observeTextSignals(title: string, content: string): ObservedTextSignalId[] {
  const combined = `${title}\n${content}`;
  const signals: ObservedTextSignalId[] = [];

  const capsMatches = combined.match(ALL_CAPS_WORD_PATTERN) ?? [];
  if (capsMatches.length >= 3) signals.push('ALL_CAPS_URGENCY');
  if (combined.includes('!')) signals.push('EXCLAMATION_PRESSURE');
  if (INSIDER_SECRECY_PATTERN.test(combined)) signals.push('INSIDER_SECRECY');
  if (combined.includes('?')) signals.push('RHETORICAL_QUESTIONING');
  if (TRANSCRIPT_DIALOGUE_PATTERN.test(content)) signals.push('TRANSCRIPT_DIALOGUE');

  return signals;
}

export interface MediaLiteracyReference {
  readonly id: 'lewandowsky2020' | 'roozenbeek2019' | 'wardle2017' | 'caulfield2017';
  readonly citation: string;
  readonly url: string;
}

/**
 * Independently verifiable scholarly and educational media-literacy references (#372).
 * Timeless, non-period-locked foundational works explaining conspiratorial rhetoric and inoculation.
 */
export const MEDIA_LITERACY_REFERENCES: readonly MediaLiteracyReference[] = [
  {
    id: 'lewandowsky2020',
    citation: 'Lewandowsky, S., & Cook, J. (2020). The Conspiracy Theory Handbook. George Mason University Center for Climate Change Communication.',
    url: 'https://www.climatechangecommunication.org/conspiracy-theory-handbook/',
  },
  {
    id: 'roozenbeek2019',
    citation: 'Roozenbeek, J., & van der Linden, S. (2019). Fake news game confers psychological resistance against online misinformation. Palgrave Communications, 5(1), 65.',
    url: 'https://doi.org/10.1057/s41599-019-0279-9',
  },
  {
    id: 'wardle2017',
    citation: 'Wardle, C., & Derakhshan, H. (2017). Information Disorder: Toward an interdisciplinary framework for research and policy making. Council of Europe Report DGI(2017)09.',
    url: 'https://rm.coe.int/information-disorder-toward-an-interdisciplinary-framework-for-researc/168076277c',
  },
  {
    id: 'caulfield2017',
    citation: 'Caulfield, M. (2017). Web Literacy for Student Fact-Checkers. Pressbooks (open educational handbook).',
    url: 'https://pressbooks.pub/webliteracy/',
  },
] as const;
