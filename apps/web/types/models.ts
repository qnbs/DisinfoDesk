import type { AIProvider } from './state';


// --- Enums ---

export enum DangerLevel {
  LOW = 'Harmlos',
  MEDIUM = 'Bedenklich',
  HIGH = 'Gefährlich',
  EXTREME = 'Demokratiegefährdend'
}

export enum DangerLevelEn {
  LOW = 'Harmless',
  MEDIUM = 'Concerning',
  HIGH = 'Dangerous',
  EXTREME = 'Threat to Democracy'
}

export enum Category {
  HISTORICAL = 'Historische Verschwörungen',
  MODERN_MYTHS = 'Moderne Mythen & Urban Legends',
  PSEUDOSCIENCE = 'Wissenschaftliche Pseudotheorien',
  GEOPOLITICS = 'Geopolitische Verschwörungen',
  HEALTH = 'Gesundheit & Medizin',
  ESOTERIC = 'Esoterik & Grenzwissen'
}

export enum CategoryEn {
  HISTORICAL = 'Historical Conspiracies',
  MODERN_MYTHS = 'Modern Myths & Urban Legends',
  PSEUDOSCIENCE = 'Pseudoscience',
  GEOPOLITICS = 'Geopolitical Conspiracies',
  HEALTH = 'Health & Medicine',
  ESOTERIC = 'Esoteric & Fringe Knowledge'
}

export const SORT_OPTIONS = ['TITLE_ASC', 'YEAR_DESC', 'YEAR_ASC'] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];
export type Language = 'de' | 'en';
export type MediaType = 'MOVIE' | 'BOOK' | 'SERIES' | 'GAME' | 'COMIC' | 'IMAGE' | 'VIDEO' | 'ARTICLE' | 'AUDIO' | 'DOCUMENTARY' | 'HOAX';
export type HoaxForm = 'NEWSPAPER' | 'BOOK' | 'TV' | 'FILM' | 'FOOTAGE';
export type FactCheckVerdict = 'VERIFIED' | 'MISLEADING' | 'UNVERIFIED' | 'SATIRE' | 'FICTION';

// --- Theory v2 supporting types (Phase 1 schema extension) ---

export type HarmLevel = 'NEGLIGIBLE' | 'INDIVIDUAL' | 'COMMUNITY' | 'DEMOCRATIC' | 'EXISTENTIAL';
export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
export type SourceVerificationStatus = 'VERIFIED' | 'CONTESTED' | 'DEBUNKED' | 'PRIMARY' | 'ARCHIVED';
export type RelatedTheoryRelation = 'PARENT' | 'CHILD' | 'SIBLING' | 'CONTRADICTS' | 'EVOLVED_FROM';

export type SourceKind = 'primary' | 'official' | 'scholarly' | 'journalism' | 'reference';

/**
 * How a specific source relates to the claim under examination (#145, #153, #400).
 * Always claim-relative — never a domain-wide trust score.
 */
export type ClaimRelation =
  | 'supports'
  | 'refutes'
  | 'contextualizes'
  | 'documents_narrative'
  | 'lead';

export interface TheorySource {
  url: string;
  /** The title as published; it is not translated. */
  titleDe: string;
  titleEn: string;
  publisher?: string;
  publishedYear?: number;
  verificationStatus: SourceVerificationStatus;
  archiveUrl?: string;
  /** What kind of source it is (#368). */
  kind?: SourceKind;
  /** How this specific source relates to the core claim (#145, #400). */
  claimRelation?: ClaimRelation;
  /** Narrower subclaim this source actually addresses, preventing over-broad attribution (#145, #400). */
  claimScopeDe?: string;
  claimScopeEn?: string;
  authors?: string;
  doi?: string;
  /** What the source documents for this entry, per language: the claim it supports or challenges. */
  noteDe?: string;
  noteEn?: string;
  /** Explicit scope, methodology, or access limitations of this source (#145, #400). */
  limitationsDe?: string;
  limitationsEn?: string;
  /** The day the page was read and the note checked against it, as an ISO date. */
  checkedOn?: string;
}

export const CLAIM_ROLES = ['core', 'embellishment'] as const;
export type ClaimRole = (typeof CLAIM_ROLES)[number];

export const CLAIM_RESULTS = [
  'documented',
  'disputed',
  'unsupported',
  'refuted',
  'untestable',
  'pending',
] as const;
export type ClaimResult = (typeof CLAIM_RESULTS)[number];

export const ENTRY_TYPES = [
  'documented_case',
  'true_core',
  'open_question',
  'without_evidence',
  'belief_and_worldview',
  'legend',
] as const;
export type TheoryEntryType = (typeof ENTRY_TYPES)[number];

export interface TheoryClaim {
  /** Stable identifier shared across German and English entries (e.g. 't15-c1'). */
  id: string;
  textDe: string;
  textEn: string;
  role: ClaimRole;
  /** Default start value is 'pending', rendered neutrally and never as 'refuted' (#153, #569). */
  result: ClaimResult;
  sources: TheorySource[];
  reasonDe: string;
  reasonEn: string;
  checkedOn?: string;
  wouldChangeDe: string;
  wouldChangeEn: string;
  /** Required when result === 'unsupported': records which reliable sources were searched. */
  searchNoteDe?: string;
  searchNoteEn?: string;
}

export interface DocumentedHarm {
  harmedDe: string;
  harmedEn: string;
  responsibleDe: string;
  responsibleEn: string;
  outcomeDe: string;
  outcomeEn: string;
  sources: TheorySource[];
}

export interface RelatedTheoryLink {
  id: string;
  relation: RelatedTheoryRelation;
  weight: number;
}

// --- Entities ---

export interface Theory {
  id: string;
  title: string;
  shortDescription: string;
  category: string;
  /** Optional since Step 6 (#146): documented real conspiracies omit dangerLevel and are excluded from Threats. */
  dangerLevel?: string;
  /** A number without a method that earlier versions showed as "virality". Only stored and imported entries have it; nothing reads it. */
  popularity?: number;
  originYear?: string;
  tags: string[];
  imageUrl?: string;
  relatedIds?: string[];
  isUserCreated?: boolean;
  lastEdited?: number;

  // --- v2 fields (additive, all optional). See docs/CONTENT_SCHEMA.md ---
  schemaVersion?: 1 | 2;
  lastUpdated?: number;
  // `references` (not `sources`) to avoid collision with TheoryDetail.sources
  // (AI-generated SourceItem[] of a different shape).
  references?: TheorySource[];
  harmLevel?: HarmLevel;
  difficulty?: Difficulty;
  factCheckNoteDe?: string;
  factCheckNoteEn?: string;
  whyItSpreadsDe?: string;
  whyItSpreadsEn?: string;
  counterArgumentsDe?: string[];
  counterArgumentsEn?: string[];
  relatedTheories?: RelatedTheoryLink[];
  linkedAuthorIds?: string[];
  linkedMediaIds?: string[];
  /** Additive editorial classification checked against assessedClaims (#153, #569). */
  entryType?: TheoryEntryType;
  /**
   * Curated single-claim assessments (2–6 per assessed entry; #153, #569).
   * Named `assessedClaims` (not `claims`) to avoid colliding with `TheoryDetail.claims?: string[]`
   * in stored AI analyses, following the same pattern as `references` vs `TheoryDetail.sources`.
   */
  assessedClaims?: TheoryClaim[];
  /** Harm and accountability record for documented real conspiracies (#146, #569). */
  documentedHarm?: DocumentedHarm;
}

export interface Author {
  id: string;
  name: string;
  lifespan: string;
  nationality: string;
  imagePlaceholder: string;
  bioDe: string;
  bioEn: string;
  focusAreas: string[];
  keyWorks: string[];
  disclaimerDe?: string;
  disclaimerEn?: string;
  imageUrl?: string; // Generated art, not a portrait
  /** Where the facts of the profile can be checked; every profile of a living person has at least two (#139). */
  sources?: AuthorSource[];
  /** The day the facts were last checked against the sources, as an ISO date. */
  checkedOn?: string;
}

export interface AuthorSource {
  label: string;
  url: string;
}

// Bias-classification scale used for media sources. Schema landed in v2.0;
// values are populated incrementally in 2.1.x as the curatorial pass completes.
// Methodology references where the rating originated so users can trace it.
export type PoliticalLean = 'L' | 'CL' | 'C' | 'CR' | 'R' | 'NONE';
export type BiasMethodology = 'AllSides' | 'MBFC' | 'AdFontes' | 'editorial';

export interface MediaSource {
  title: string;
  url: string;
}

export interface MediaItem {
  id: string;
  /** The original title. */
  title: string;
  titleDe?: string;
  /** What a hoax was made as. */
  hoaxForm?: HoaxForm;
  /** Spreads false claims as fact: shown with a notice and without a way to watch or buy it. */
  contextOnly?: boolean;
  /** Entries of the archive that the work is about. */
  theoryIds?: string[];
  sources?: MediaSource[];
  type: MediaType;
  year: number;
  creator: string;
  descriptionDe: string;
  descriptionEn: string;
  tags: string[];
  /** A percentage without a method that earlier versions showed. Only imported items have it; nothing reads it. */
  realityScore?: number;
  /** Missing when nobody has rated the item. */
  complexity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'MINDBENDING';
  relatedTheoryTags: string[];
  sourceUrl?: string;
  factCheckVerdict?: FactCheckVerdict;
  satiricalCounterpartTitle?: string;
  satiricalPreviewDe?: string;
  satiricalPreviewEn?: string;
  linkedAuthorIds?: string[];
  factCheckNoteDe?: string;
  factCheckNoteEn?: string;
  whyItSpreadsDe?: string;
  whyItSpreadsEn?: string;
  learningPromptDe?: string;
  learningPromptEn?: string;
  disclaimerDe?: string;
  disclaimerEn?: string;
  imageUrl?: string; // Generated art URL
  politicalLean?: PoliticalLean;
  biasMethodology?: BiasMethodology;
  biasSourceUrl?: string;
}

export const EVIDENCE_TIERS = ['STRONG', 'LIMITED', 'WEAK', 'CONTRADICTED', 'DOCUMENTED', 'INSUFFICIENT'] as const;
export type EvidenceTier = (typeof EVIDENCE_TIERS)[number];

/** Which model wrote a text, as far as the provider said so. */
export interface MadeBy {
  provider: AIProvider;
  model: string;
  /** The company that ran the model, if an intermediary such as OpenRouter named it. */
  host?: string;
  /** What the provider reported as cost, in US dollars; never an estimate. */
  costUsd?: number;
}

/** How an analysis came about. Analyses from before 2.1.0 have none. */
export interface AnalysisOrigin extends MadeBy {
  promptVersion: number;
  /** A search returned pages. Without it, the model answered from what it has stored. */
  retrieved: boolean;
}

export interface TheoryDetail extends Theory {
  fullDescription: string;
  originStory: string;
  /** What speaks against the claims. The name is older than the outcome-open prompts. */
  debunking: string;
  scientificConsensus: string;
  sources: SourceItem[];
  lastUpdated?: number;
  claims?: string[];
  evidenceFor?: string;
  uncertainty?: string;
  evidenceTier?: EvidenceTier;
  origin?: AnalysisOrigin;
}

/**
 * How a reference reached the app. There is deliberately no "verified" value:
 * nothing in the app checks that a source exists or supports a claim.
 * - RETRIEVED: returned by a search/grounding tool, with a web URL
 * - SUGGESTED: named by a model; existence unchecked
 * - CURATED: part of the bundled dataset
 * - NOTICE: app-generated message, not a source
 */
export type SourceProvenance = 'RETRIEVED' | 'SUGGESTED' | 'CURATED' | 'NOTICE';

export interface SourceItem {
  title: string;
  url?: string;
  snippet?: string;
  /** 'ACADEMIC' only survives in legacy stored records; see utils/sourceAttribution. */
  sourceType?: 'WEB' | 'ACADEMIC' | 'NEWS' | 'UNKNOWN' | 'LOCAL';
  provenance?: SourceProvenance;
}
