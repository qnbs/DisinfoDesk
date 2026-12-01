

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

export type SortOption = 'POPULARITY_DESC' | 'POPULARITY_ASC' | 'YEAR_DESC' | 'YEAR_ASC' | 'TITLE_ASC';
export type Language = 'de' | 'en';
export type MediaType = 'MOVIE' | 'BOOK' | 'SERIES' | 'GAME' | 'COMIC' | 'IMAGE' | 'VIDEO' | 'ARTICLE';
export type FactCheckVerdict = 'VERIFIED' | 'MISLEADING' | 'UNVERIFIED' | 'SATIRE' | 'FICTION';

// --- Theory v2 supporting types (Phase 1 schema extension) ---

export type HarmLevel = 'NEGLIGIBLE' | 'INDIVIDUAL' | 'COMMUNITY' | 'DEMOCRATIC' | 'EXISTENTIAL';
export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
export type SourceVerificationStatus = 'VERIFIED' | 'CONTESTED' | 'DEBUNKED' | 'PRIMARY' | 'ARCHIVED';
export type RelatedTheoryRelation = 'PARENT' | 'CHILD' | 'SIBLING' | 'CONTRADICTS' | 'EVOLVED_FROM';

export interface TheorySource {
  url: string;
  titleDe: string;
  titleEn: string;
  publisher?: string;
  publishedYear?: number;
  verificationStatus: SourceVerificationStatus;
  archiveUrl?: string;
}

export interface RelatedTheoryLink {
  id: string;
  relation: RelatedTheoryRelation;
  weight: number;
}

export interface DebunkingEvent {
  year: string;
  eventDe: string;
  eventEn: string;
  source?: string;
}

export interface AuthorTimelineEntry {
  year: string;
  event: string;
  significance: string;
}

export interface InfluenceMetrics {
  mainPlatforms: string[];
  peakReach: string;
  estimatedAudience: string;
  peakYear?: number;
}

// --- Entities ---

export interface Theory {
  id: string;
  title: string;
  shortDescription: string;
  category: string;
  dangerLevel: string;
  popularity: number; // 0-100
  originYear?: string;
  tags: string[];
  imageUrl?: string;
  videoUrl?: string;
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
}

export interface Author {
  id: string;
  name: string;
  lifespan: string;
  birthYear?: number;
  nationality: string;
  imagePlaceholder: string;
  bioDe: string;
  bioEn: string;
  fullBio: string;
  fullBioDe?: string;
  fullBioEn?: string;
  focusAreas: string[];
  occupation: string[];
  keyWorks: string[];
  notableWorks: string[];
  influenceLevel: number; // 1-100
  influenceScore?: number;
  keyClaims: string[];
  affiliations?: string[];
  affiliatedMedia: string[];
  relatedMediaIds: string[];
  timeline: AuthorTimelineEntry[];
  influenceMetrics: InfluenceMetrics;
  rhetoricalStyle: string;
  controversiesAndDebunkings: string[];
  educationalInsights: string;
  sources: string[];
  debunkingTimeline?: DebunkingEvent[];
  factCheckNoteDe?: string;
  factCheckNoteEn?: string;
  whyItSpreadsDe?: string;
  whyItSpreadsEn?: string;
  learningPromptDe?: string;
  learningPromptEn?: string;
  disclaimerDe?: string;
  disclaimerEn?: string;
  website?: string;
  imageUrl?: string; // Generated art URL
}

// Bias-classification scale used for media sources. Schema landed in v2.0;
// values are populated incrementally in 2.1.x as the curatorial pass completes.
// Methodology references where the rating originated so users can trace it.
export type PoliticalLean = 'L' | 'CL' | 'C' | 'CR' | 'R' | 'NONE';
export type BiasMethodology = 'AllSides' | 'MBFC' | 'AdFontes' | 'editorial';

export interface MediaItem {
  id: string;
  title: string;
  type: MediaType;
  year: number;
  creator: string;
  descriptionDe: string;
  descriptionEn: string;
  tags: string[];
  realityScore: number;
  complexity: 'LOW' | 'MEDIUM' | 'HIGH' | 'MINDBENDING';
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

export interface TheoryDetail extends Theory {
  fullDescription: string;
  originStory: string;
  debunking: string;
  scientificConsensus: string;
  sources: SourceItem[];
  lastUpdated?: number;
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
