import type { Author, Language, MediaItem, Theory } from '../../types';
import type { OnlineFormat } from '../../types/formats';
import { sourcesOf } from '../../data/references';
import { pickLocalized } from '../../utils/localizedContent';
import { heuristicRegistry, type HeuristicRegistry } from './heuristicRegistry';

/**
 * Pure offline bilingual (DE/EN) BM25+ lexical retrieval & evidence navigation engine (#434).
 *
 * Guarantees:
 * - Zero network calls; deterministic ranking (`score desc`, `id asc`).
 * - Bilingual DE/EN normalization with German umlaut/eszett recall (`ä/ae`, `ö/oe`, `ü/ue`, `ß/ss`).
 * - Explicit separation between lexical BM25+ relevance and factual credibility.
 * - Explicit abstention (`abstained: true`, `hits: []`) on empty or unmatched queries.
 * - Content-hashed index caching that invalidates immediately on any theory, author, media, or reference mutation.
 */

export const MAX_QUERY_CHARS = 512;
export const MAX_SEARCH_RESULTS = 100;

export type RetrievalEntityType = 'theory' | 'author' | 'media' | 'reference';

export interface RetrievalDocument {
  id: string;
  entityId: string;
  entityType: RetrievalEntityType;
  title: string;
  subtitle: string;
  body: string;
  tags: readonly string[];
  aliases: readonly string[];
  category?: string;
  link: string;
  sourceUrl?: string;
  verificationStatus?: string;
  isUserCreated?: boolean;
}

export interface RetrievalHit {
  id: string;
  entityId: string;
  entityType: RetrievalEntityType;
  title: string;
  subtitle: string;
  excerpt: string;
  link: string;
  category?: string;
  sourceUrl?: string;
  verificationStatus?: string;
  /** Strictly lexical BM25+ match score — never a truth or credibility score. */
  score: number;
  relevanceKind: 'lexical-bm25-plus';
  matchedTerms: string[];
  matchedPhrases: string[];
}

export interface RetrievalSearchOptions {
  entityTypes?: readonly RetrievalEntityType[];
  category?: string;
  limit?: number;
  includeExcerpts?: boolean;
}

export interface RetrievalSearchResult {
  query: string;
  hits: RetrievalHit[];
  totalMatched: number;
  abstained: boolean;
  relevanceKind: 'lexical-bm25-plus';
  limitations: string[];
}

export interface ParsedSearchQuery {
  rawTrimmed: string;
  normalizedFull: string;
  terms: string[];
  phrases: string[];
  isEmpty: boolean;
}

export interface ExcerptOptions {
  body: string;
  terms: readonly string[];
  phrases: readonly string[];
  maxChars?: number;
}

export interface CorpusSnapshot {
  language: Language;
  theories: readonly Theory[];
  authors: readonly Author[];
  media: readonly MediaItem[];
  /** Channels, podcasts and shows. Only the search passes them; the assistant must not cite them. */
  formats?: readonly OnlineFormat[];
}

export interface SearchCatalogTaskInput {
  query: string;
  snapshot: CorpusSnapshot;
  options?: RetrievalSearchOptions;
}

interface IndexedEntry {
  doc: RetrievalDocument;
  normalizedId: string;
  normalizedTitle: string;
  normalizedSearchable: string;
  weightedTermFreq: Map<string, number>;
  docLength: number;
}

interface Bm25CorpusStats {
  docCount: number;
  avgDocLength: number;
  df: ReadonlyMap<string, number>;
}

interface Bm25TermParams {
  tf: number;
  termDf: number;
  docCount: number;
  normLen: number;
}

interface ScoredMatch {
  score: number;
  matchedTerms: string[];
  matchedPhrases: string[];
}

interface RetrievalFilterState {
  typeSet: ReadonlySet<RetrievalEntityType> | null;
  normalizedCategory: string | null;
}

const DE_EN_STOPWORDS: ReadonlySet<string> = new Set([
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einer', 'einem', 'einen', 'eines',
  'und', 'oder', 'aber', 'ist', 'sind', 'war', 'waren', 'wird', 'werden', 'hat', 'haben',
  'von', 'vom', 'zu', 'zum', 'zur', 'im', 'in', 'am', 'an', 'auf', 'mit', 'fuer', 'fur',
  'aus', 'bei', 'nach', 'ueber', 'uber', 'unter', 'vor', 'als', 'auch', 'nicht', 'nur',
  'sich', 'wie', 'was', 'wer', 'wo', 'es', 'er', 'sie', 'wir', 'ihr', 'man', 'dass', 'so',
  'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'of', 'to', 'on', 'at', 'by', 'for', 'with',
  'about', 'from', 'into', 'over', 'after', 'not', 'no', 'this', 'that', 'these', 'those',
  'it', 'its', 'they', 'their', 'we', 'our', 'you', 'your', 'as', 'if',
]);

const UMLAUT_PATTERN = /[äöü]/;
const TOKEN_SPLIT_PATTERN = /[^\p{L}\p{N}]+/gu;
const BM25_K1 = 1.5;
const BM25_B = 0.75;
const BM25_DELTA = 0.5;
const TITLE_WEIGHT = 3.0;
const TAG_WEIGHT = 2.2;
const SUBTITLE_WEIGHT = 1.5;
const BODY_WEIGHT = 1.0;

const LEXICAL_LIMITATION_NOTE =
  'Lexical BM25+ match over local catalog and curated references only — relevance score is not a truth or credibility rating.';

/** Lowercase, fold ß -> ss, and strip Unicode combining diacritics (NFD). */
export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function expandIndexedWord(word: string): string[] {
  const base = normalizeSearchText(word);
  if (base.length < 2) return [];
  if (!UMLAUT_PATTERN.test(word)) return [base];
  const digraph = word
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return digraph.length >= 2 && digraph !== base ? [base, digraph] : [base];
}

/** Tokenize text for indexing, emitting NFD base tokens plus German umlaut digraph variants. */
export function tokenizeForIndex(raw: string): string[] {
  return raw
    .toLowerCase()
    .split(TOKEN_SPLIT_PATTERN)
    .filter((word) => word.length > 0)
    .flatMap(expandIndexedWord);
}

/** Tokenize query terms, dropping DE/EN stopwords only when meaningful terms remain. */
export function tokenizeQueryTerms(raw: string): string[] {
  const all = raw
    .toLowerCase()
    .split(TOKEN_SPLIT_PATTERN)
    .map(normalizeSearchText)
    .filter((token) => token.length >= 2);
  const meaningful = all.filter((token) => !DE_EN_STOPWORDS.has(token));
  return meaningful.length > 0 ? meaningful : all;
}

/** Parse a user query into normalized terms and quoted exact phrases within safe length bounds. */
export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const rawTrimmed = rawQuery.slice(0, MAX_QUERY_CHARS).trim();
  if (!rawTrimmed) {
    return { rawTrimmed: '', normalizedFull: '', terms: [], phrases: [], isEmpty: true };
  }

  const phrases: string[] = [];
  const remainder = rawTrimmed.replace(/"([^"]+)"/g, (_, inner: string) => {
    const normalizedPhrase = normalizeSearchText(inner).replace(TOKEN_SPLIT_PATTERN, ' ').trim();
    if (normalizedPhrase.length >= 2) phrases.push(normalizedPhrase);
    return ' ';
  });

  const terms = Array.from(
    new Set([...tokenizeQueryTerms(remainder), ...phrases.flatMap(tokenizeQueryTerms)]),
  );
  return {
    rawTrimmed,
    normalizedFull: normalizeSearchText(rawTrimmed).replace(/\s+/g, ' ').trim(),
    terms,
    phrases,
    isEmpty: terms.length === 0 && phrases.length === 0,
  };
}

/** Extract a bounded excerpt directly from source text centered on the first matched phrase/term. */
export function extractMatchedExcerpt(options: ExcerptOptions): string {
  const maxChars = options.maxChars ?? 180;
  const compact = options.body.replace(/\s+/g, ' ').trim();
  if (compact.length <= maxChars) return compact;

  const normalized = normalizeSearchText(compact);
  const needles = [...options.phrases, ...options.terms].filter(Boolean);
  const hitIndex = needles.map((needle) => normalized.indexOf(needle)).find((idx) => idx >= 0) ?? -1;
  if (hitIndex < 0) return `${compact.slice(0, maxChars - 1).trimEnd()}…`;

  const start = Math.max(0, hitIndex - Math.floor(maxChars / 2));
  const end = Math.min(compact.length, start + maxChars);
  return `${start > 0 ? '…' : ''}${compact.slice(start, end).trim()}${end < compact.length ? '…' : ''}`;
}

function addWeightedTokens(target: { freq: Map<string, number>; text: string; weight: number }): number {
  let added = 0;
  for (const token of tokenizeForIndex(target.text)) {
    target.freq.set(token, (target.freq.get(token) ?? 0) + target.weight);
    added += target.weight;
  }
  return added;
}

function indexSingleDocument(doc: RetrievalDocument): IndexedEntry {
  const freq = new Map<string, number>();
  let docLength = 0;
  docLength += addWeightedTokens({ freq, text: doc.title, weight: TITLE_WEIGHT });
  docLength += addWeightedTokens({ freq, text: [...doc.tags, ...doc.aliases].join(' '), weight: TAG_WEIGHT });
  docLength += addWeightedTokens({ freq, text: doc.subtitle, weight: SUBTITLE_WEIGHT });
  docLength += addWeightedTokens({ freq, text: doc.body, weight: BODY_WEIGHT });

  const searchable = `${doc.title} ${doc.subtitle} ${doc.tags.join(' ')} ${doc.aliases.join(' ')} ${doc.body}`;
  const normalizedSearchable = ` ${normalizeSearchText(searchable).replace(TOKEN_SPLIT_PATTERN, ' ').trim()} `;
  return {
    doc,
    normalizedId: normalizeSearchText(doc.id),
    normalizedTitle: normalizeSearchText(doc.title),
    normalizedSearchable,
    weightedTermFreq: freq,
    docLength: Math.max(docLength, 1),
  };
}

function buildDocumentFrequency(entries: readonly IndexedEntry[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const entry of entries) {
    for (const term of entry.weightedTermFreq.keys()) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }
  return df;
}

function matchesFilters(doc: RetrievalDocument, filters: RetrievalFilterState): boolean {
  if (filters.typeSet && !filters.typeSet.has(doc.entityType)) return false;
  if (filters.normalizedCategory && normalizeSearchText(doc.category ?? '') !== filters.normalizedCategory) {
    return false;
  }
  return true;
}

function computeBm25TermScore(params: Bm25TermParams): number {
  const idf = Math.log(1 + (params.docCount - params.termDf + 0.5) / (params.termDf + 0.5));
  const denom = params.tf + BM25_K1 * (1 - BM25_B + BM25_B * params.normLen);
  return idf * ((params.tf * (BM25_K1 + 1)) / denom + BM25_DELTA);
}

function scoreEntryBm25Plus(
  entry: IndexedEntry,
  parsed: ParsedSearchQuery,
  stats: Bm25CorpusStats,
): ScoredMatch {
  const matchedPhrases = parsed.phrases.filter((phrase) => entry.normalizedSearchable.includes(` ${phrase} `));
  if (parsed.phrases.length > 0 && matchedPhrases.length === 0) {
    return { score: 0, matchedTerms: [], matchedPhrases: [] };
  }

  let score = matchedPhrases.length * 4.0;
  const matchedTerms: string[] = [];
  const normLen = entry.docLength / stats.avgDocLength;

  for (const term of parsed.terms) {
    const tf = entry.weightedTermFreq.get(term) ?? 0;
    if (tf <= 0) continue;
    matchedTerms.push(term);
    score += computeBm25TermScore({
      tf,
      termDf: stats.df.get(term) ?? 0,
      docCount: stats.docCount,
      normLen,
    });
  }

  if (entry.normalizedId === parsed.normalizedFull) score += 8.0;
  if (entry.normalizedTitle === parsed.normalizedFull) score += 6.0;
  return { score, matchedTerms, matchedPhrases };
}

function compareHitsDeterministically(a: RetrievalHit, b: RetrievalHit): number {
  const diff = b.score - a.score;
  if (Math.abs(diff) > 1e-9) return diff;
  return a.id.localeCompare(b.id);
}

function buildEmptySearchResult(params: { query: string; corpusEmpty: boolean }): RetrievalSearchResult {
  return {
    query: params.query,
    hits: [],
    totalMatched: 0,
    abstained: true,
    relevanceKind: 'lexical-bm25-plus',
    limitations: [
      params.corpusEmpty
        ? 'Local retrieval corpus is empty; no records available to rank.'
        : 'Query contains no searchable terms; enter at least one keyword or quoted phrase.',
    ],
  };
}

function toRetrievalHit(params: {
  doc: RetrievalDocument;
  scored: ScoredMatch;
  includeExcerpts: boolean;
}): RetrievalHit {
  const { doc, scored, includeExcerpts } = params;
  return {
    id: doc.id,
    entityId: doc.entityId,
    entityType: doc.entityType,
    title: doc.title,
    subtitle: doc.subtitle,
    excerpt: includeExcerpts
      ? extractMatchedExcerpt({
          body: doc.body,
          terms: scored.matchedTerms,
          phrases: scored.matchedPhrases,
        })
      : '',
    link: doc.link,
    category: doc.category,
    sourceUrl: doc.sourceUrl,
    verificationStatus: doc.verificationStatus,
    score: Number(scored.score.toFixed(4)),
    relevanceKind: 'lexical-bm25-plus',
    matchedTerms: scored.matchedTerms,
    matchedPhrases: scored.matchedPhrases,
  };
}

export class LocalRetrievalIndex {
  private readonly entries: readonly IndexedEntry[];
  private readonly stats: Bm25CorpusStats;

  constructor(documents: readonly RetrievalDocument[]) {
    const deduped = new Map<string, RetrievalDocument>();
    for (const doc of documents) deduped.set(doc.id, doc);
    this.entries = Array.from(deduped.values()).map(indexSingleDocument);
    const totalLen = this.entries.reduce((sum, item) => sum + item.docLength, 0);
    this.stats = {
      docCount: this.entries.length,
      avgDocLength: this.entries.length > 0 ? totalLen / this.entries.length : 1,
      df: buildDocumentFrequency(this.entries),
    };
  }

  get size(): number {
    return this.entries.length;
  }

  private collectHits(parsed: ParsedSearchQuery, options: RetrievalSearchOptions): RetrievalHit[] {
    const filters: RetrievalFilterState = {
      typeSet: options.entityTypes?.length ? new Set(options.entityTypes) : null,
      normalizedCategory: options.category ? normalizeSearchText(options.category) : null,
    };
    const includeExcerpts = options.includeExcerpts ?? true;
    const hits: RetrievalHit[] = [];

    for (const entry of this.entries) {
      if (!matchesFilters(entry.doc, filters)) continue;
      const scored = scoreEntryBm25Plus(entry, parsed, this.stats);
      if (scored.score > 0) hits.push(toRetrievalHit({ doc: entry.doc, scored, includeExcerpts }));
    }
    return hits.sort(compareHitsDeterministically);
  }

  search(rawQuery: string, options: RetrievalSearchOptions = {}): RetrievalSearchResult {
    const parsed = parseSearchQuery(rawQuery);
    if (parsed.isEmpty || this.entries.length === 0) {
      return buildEmptySearchResult({ query: parsed.rawTrimmed, corpusEmpty: this.entries.length === 0 });
    }

    const limit = Math.max(1, Math.min(options.limit ?? 20, MAX_SEARCH_RESULTS));
    const hits = this.collectHits(parsed, options);
    const bounded = hits.slice(0, limit);
    const noMatchNote = 'No local catalog or curated reference entries matched this query.';
    return {
      query: parsed.rawTrimmed,
      hits: bounded,
      totalMatched: hits.length,
      abstained: bounded.length === 0,
      relevanceKind: 'lexical-bm25-plus',
      limitations: [bounded.length === 0 ? noMatchNote : LEXICAL_LIMITATION_NOTE],
    };
  }
}

export function createLocalRetrievalIndex(documents: readonly RetrievalDocument[]): LocalRetrievalIndex {
  return new LocalRetrievalIndex(documents);
}

function theoryToDocuments(params: { theory: Theory; language: Language }): RetrievalDocument[] {
  const { theory, language } = params;
  const notes = [
    theory.shortDescription,
    pickLocalized(language, theory.factCheckNoteDe, theory.factCheckNoteEn),
    pickLocalized(language, theory.whyItSpreadsDe, theory.whyItSpreadsEn),
    ...(language === 'de' ? theory.counterArgumentsDe ?? [] : theory.counterArgumentsEn ?? []),
  ]
    .filter(Boolean)
    .join(' ');

  const docs: RetrievalDocument[] = [
    {
      id: theory.id,
      entityId: theory.id,
      entityType: 'theory',
      title: theory.title,
      subtitle: theory.category,
      body: notes,
      tags: theory.tags,
      aliases: theory.originYear ? [theory.id, theory.originYear] : [theory.id],
      category: theory.category,
      link: `/archive/${theory.id}`,
      isUserCreated: theory.isUserCreated,
    },
  ];

  const refs = sourcesOf(theory);
  refs.forEach((ref, idx) => {
    docs.push({
      id: `ref:${theory.id}:${idx}`,
      entityId: theory.id,
      entityType: 'reference',
      title: pickLocalized(language, ref.titleDe, ref.titleEn),
      subtitle: [ref.publisher, ref.publishedYear].filter(Boolean).join(' · ') || theory.title,
      body: [pickLocalized(language, ref.noteDe, ref.noteEn), ref.authors, ref.doi, theory.title]
        .filter(Boolean)
        .join(' '),
      tags: [ref.verificationStatus, ...(ref.kind ? [ref.kind] : [])],
      aliases: [theory.id, ...(ref.doi ? [ref.doi] : [])],
      category: theory.category,
      link: `/archive/${theory.id}`,
      sourceUrl: ref.url,
      verificationStatus: ref.verificationStatus,
    });
  });

  return docs;
}

function authorToDocument(params: { author: Author; language: Language }): RetrievalDocument {
  const { author, language } = params;
  return {
    id: author.id,
    entityId: author.id,
    entityType: 'author',
    title: author.name,
    subtitle: `${author.nationality} (${author.lifespan})`,
    body: [pickLocalized(language, author.bioDe, author.bioEn), ...author.keyWorks].filter(Boolean).join(' '),
    tags: author.focusAreas,
    aliases: [author.id, author.nationality],
    link: `/authors/${author.id}`,
  };
}

function mediaToDocument(params: { item: MediaItem; language: Language }): RetrievalDocument {
  const { item, language } = params;
  return {
    id: item.id,
    entityId: item.id,
    entityType: 'media',
    title: (language === 'de' && item.titleDe) || item.title,
    subtitle: `${item.type} (${item.year})${item.factCheckVerdict ? ` · ${item.factCheckVerdict}` : ''}`,
    body: [pickLocalized(language, item.descriptionDe, item.descriptionEn), pickLocalized(language, item.factCheckNoteDe, item.factCheckNoteEn), item.creator, String(item.year)]
      .filter(Boolean)
      .join(' '),
    tags: [...item.tags, ...item.relatedTheoryTags],
    aliases: [item.id, item.title, item.creator, item.type, ...(item.linkedAuthorIds ?? [])],
    link: `/media/${item.id}`,
    sourceUrl: item.sourceUrl ?? item.sources?.[0]?.url,
  };
}

function formatToDocument(params: { format: OnlineFormat; language: Language }): RetrievalDocument {
  const { format, language } = params;
  const guests = format.episodes.flatMap((episode) => episode.guests.map(({ name }) => name));
  return {
    id: format.id,
    entityId: format.id,
    entityType: 'media',
    title: format.name,
    subtitle: `${format.makers} (${format.since})`,
    body: [pickLocalized(language, format.aboutDe, format.aboutEn), ...format.episodes.map(({ title }) => title)].join(' '),
    tags: ['Podcast', 'YouTube', ...new Set(guests)],
    aliases: [format.id],
    link: `/media/formats/${format.id}`,
  };
}

export function buildCorpusDocuments(snapshot: CorpusSnapshot): RetrievalDocument[] {
  const docs: RetrievalDocument[] = [];
  for (const theory of snapshot.theories) {
    docs.push(...theoryToDocuments({ theory, language: snapshot.language }));
  }
  for (const author of snapshot.authors) {
    docs.push(authorToDocument({ author, language: snapshot.language }));
  }
  for (const item of snapshot.media) {
    docs.push(mediaToDocument({ item, language: snapshot.language }));
  }
  for (const format of snapshot.formats ?? []) {
    docs.push(formatToDocument({ format, language: snapshot.language }));
  }
  return docs;
}

function fnv1aUpdate(state: { hash: number }, chunk: string): void {
  let h = state.hash;
  for (let i = 0; i < chunk.length; i += 1) {
    h ^= chunk.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  state.hash = h >>> 0;
}

function computeCorpusFingerprint(snapshot: CorpusSnapshot): string {
  const state = { hash: 0x811c9dc5 };
  fnv1aUpdate(state, snapshot.language);
  for (const doc of buildCorpusDocuments(snapshot)) {
    fnv1aUpdate(state, `\u001e${doc.id}\u001f${doc.title}\u001f${doc.subtitle}\u001f${doc.body}\u001f${doc.tags.join(',')}`);
  }
  return `${snapshot.language}:${snapshot.theories.length}:${snapshot.authors.length}:${snapshot.media.length}:${state.hash.toString(16)}`;
}

const MAX_CACHED_INDICES = 4;
const indexCache = new Map<string, LocalRetrievalIndex>();

/** Retrieve or rebuild a content-hashed offline BM25+ index (auto-invalidates on any corpus content change). */
export function getCachedRetrievalIndex(snapshot: CorpusSnapshot): LocalRetrievalIndex {
  const fingerprint = computeCorpusFingerprint(snapshot);
  const existing = indexCache.get(fingerprint);
  if (existing) return existing;

  const built = createLocalRetrievalIndex(buildCorpusDocuments(snapshot));
  if (indexCache.size >= MAX_CACHED_INDICES) {
    const oldestKey = indexCache.keys().next().value;
    if (oldestKey !== undefined) indexCache.delete(oldestKey);
  }
  indexCache.set(fingerprint, built);
  return built;
}

export function clearRetrievalIndexCache(): void {
  indexCache.clear();
}

function executeCatalogSearch(params: { input: SearchCatalogTaskInput; includeExcerpts: boolean }) {
  const index = getCachedRetrievalIndex(params.input.snapshot);
  const result = index.search(params.input.query, {
    ...params.input.options,
    includeExcerpts: params.includeExcerpts,
  });
  return {
    data: result.abstained ? null : result,
    abstained: result.abstained,
    sourceIds: Array.from(new Set(result.hits.map((hit) => hit.entityId))),
    retrievalMode: 'local-lexical' as const,
    limitations: result.limitations,
  };
}

/** Register deterministic `searchCatalog` basic & advanced handlers on the shared registry (#434). */
export function registerLocalRetrievalTasks(registry: HeuristicRegistry = heuristicRegistry): void {
  registry.register<SearchCatalogTaskInput, RetrievalSearchResult>({
    taskId: 'searchCatalog',
    tier: 'basic',
    ruleVersion: 'retrieval-bm25-basic-v1',
    maxInputChars: MAX_QUERY_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.query.length,
    execute: (input) => executeCatalogSearch({ input, includeExcerpts: false }),
  });

  registry.register<SearchCatalogTaskInput, RetrievalSearchResult>({
    taskId: 'searchCatalog',
    tier: 'advanced',
    ruleVersion: 'retrieval-bm25-plus-v1',
    maxInputChars: MAX_QUERY_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.query.length,
    execute: (input) => executeCatalogSearch({ input, includeExcerpts: true }),
  });
}

registerLocalRetrievalTasks(heuristicRegistry);
