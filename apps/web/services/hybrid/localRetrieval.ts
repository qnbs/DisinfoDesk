import type { Author, Language, MediaItem, Theory } from '../../types';
import { CATALOG_REFERENCES } from '../../data/references';
import { pickLocalized } from '../../utils/localizedContent';
import { heuristicRegistry, type HeuristicRegistry } from './heuristicRegistry';
import {
  MAX_QUERY_CHARS,
  extractMatchedExcerpt,
  normalizeSearchText,
  parseSearchQuery,
  tokenizeForIndex,
  type ParsedSearchQuery,
} from './localRetrievalTokenizer';

/**
 * Pure offline bilingual (DE/EN) BM25+ lexical retrieval & evidence navigation engine (#434).
 *
 * Guarantees:
 * - Zero network calls; deterministic ranking (`score desc`, `id asc`).
 * - Explicit separation between lexical BM25+ relevance and factual credibility.
 * - Explicit abstention (`abstained: true`, `hits: []`) on empty or unmatched queries.
 * - Fingerprint-backed index invalidation when user entries are added, edited, or deleted.
 */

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

interface IndexedEntry {
  doc: RetrievalDocument;
  normalizedId: string;
  normalizedTitle: string;
  normalizedSearchable: string;
  weightedTermFreq: Map<string, number>;
  docLength: number;
}

const BM25_K1 = 1.5;
const BM25_B = 0.75;
const BM25_DELTA = 0.5;
const TITLE_WEIGHT = 3.0;
const TAG_WEIGHT = 2.2;
const BODY_WEIGHT = 1.0;

const LEXICAL_LIMITATION_NOTE =
  'Lexical BM25+ match over local catalog and curated references only — relevance score is not a truth or credibility rating.';

function addWeightedTokens(freq: Map<string, number>, text: string, weight: number): number {
  let added = 0;
  for (const token of tokenizeForIndex(text)) {
    freq.set(token, (freq.get(token) ?? 0) + weight);
    added += weight;
  }
  return added;
}

function indexSingleDocument(doc: RetrievalDocument): IndexedEntry {
  const weightedTermFreq = new Map<string, number>();
  let docLength = 0;
  docLength += addWeightedTokens(weightedTermFreq, doc.title, TITLE_WEIGHT);
  docLength += addWeightedTokens(weightedTermFreq, [...doc.tags, ...doc.aliases].join(' '), TAG_WEIGHT);
  docLength += addWeightedTokens(weightedTermFreq, doc.body, BODY_WEIGHT);

  const searchable = `${doc.title} ${doc.subtitle} ${doc.tags.join(' ')} ${doc.aliases.join(' ')} ${doc.body}`;
  return {
    doc,
    normalizedId: normalizeSearchText(doc.id),
    normalizedTitle: normalizeSearchText(doc.title),
    normalizedSearchable: normalizeSearchText(searchable),
    weightedTermFreq,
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

function matchesFilters(
  doc: RetrievalDocument,
  typeSet: ReadonlySet<RetrievalEntityType> | null,
  normalizedCategory: string | null,
): boolean {
  if (typeSet && !typeSet.has(doc.entityType)) return false;
  if (normalizedCategory && normalizeSearchText(doc.category ?? '') !== normalizedCategory) return false;
  return true;
}

function computeBm25TermScore(
  tf: number,
  termDf: number,
  docCount: number,
  normLen: number,
): number {
  const idf = Math.log(1 + (docCount - termDf + 0.5) / (termDf + 0.5));
  return idf * ((tf * (BM25_K1 + 1)) / (tf + BM25_K1 * (1 - BM25_B + BM25_B * normLen)) + BM25_DELTA);
}

function scoreEntryBm25Plus(
  entry: IndexedEntry,
  parsed: ParsedSearchQuery,
  docCount: number,
  avgDocLength: number,
  df: ReadonlyMap<string, number>,
): { score: number; matchedTerms: string[]; matchedPhrases: string[] } {
  const matchedPhrases = parsed.phrases.filter((phrase) => entry.normalizedSearchable.includes(phrase));
  if (parsed.phrases.length > 0 && matchedPhrases.length === 0) {
    return { score: 0, matchedTerms: [], matchedPhrases: [] };
  }

  let score = matchedPhrases.length * 4.0;
  const matchedTerms: string[] = [];
  const normLen = entry.docLength / avgDocLength;

  for (const term of parsed.terms) {
    const tf = entry.weightedTermFreq.get(term) ?? 0;
    if (tf <= 0) continue;
    matchedTerms.push(term);
    score += computeBm25TermScore(tf, df.get(term) ?? 0, docCount, normLen);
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

function buildEmptySearchResult(query: string, corpusEmpty: boolean): RetrievalSearchResult {
  return {
    query,
    hits: [],
    totalMatched: 0,
    abstained: true,
    relevanceKind: 'lexical-bm25-plus',
    limitations: [
      corpusEmpty
        ? 'Local retrieval corpus is empty; no records available to rank.'
        : 'Query contains no searchable terms; enter at least one keyword or quoted phrase.',
    ],
  };
}

function toRetrievalHit(
  doc: RetrievalDocument,
  scored: { score: number; matchedTerms: string[]; matchedPhrases: string[] },
  includeExcerpts: boolean,
): RetrievalHit {
  return {
    id: doc.id,
    entityId: doc.entityId,
    entityType: doc.entityType,
    title: doc.title,
    subtitle: doc.subtitle,
    excerpt: includeExcerpts
      ? extractMatchedExcerpt(doc.body, scored.matchedTerms, scored.matchedPhrases)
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
  private readonly df: ReadonlyMap<string, number>;
  private readonly avgDocLength: number;

  constructor(documents: readonly RetrievalDocument[]) {
    const deduped = new Map<string, RetrievalDocument>();
    for (const doc of documents) {
      deduped.set(doc.id, doc);
    }
    this.entries = Array.from(deduped.values()).map(indexSingleDocument);
    this.df = buildDocumentFrequency(this.entries);
    const totalLen = this.entries.reduce((sum, item) => sum + item.docLength, 0);
    this.avgDocLength = this.entries.length > 0 ? totalLen / this.entries.length : 1;
  }

  get size(): number {
    return this.entries.length;
  }

  search(rawQuery: string, options: RetrievalSearchOptions = {}): RetrievalSearchResult {
    const parsed = parseSearchQuery(rawQuery);
    if (parsed.isEmpty || this.entries.length === 0) {
      return buildEmptySearchResult(parsed.rawTrimmed, this.entries.length === 0);
    }

    const typeSet = options.entityTypes?.length ? new Set(options.entityTypes) : null;
    const normalizedCategory = options.category ? normalizeSearchText(options.category) : null;
    const includeExcerpts = options.includeExcerpts ?? true;
    const limit = Math.max(1, Math.min(options.limit ?? 20, 100));

    const hits: RetrievalHit[] = [];
    for (const entry of this.entries) {
      if (!matchesFilters(entry.doc, typeSet, normalizedCategory)) continue;
      const scored = scoreEntryBm25Plus(entry, parsed, this.entries.length, this.avgDocLength, this.df);
      if (scored.score > 0) hits.push(toRetrievalHit(entry.doc, scored, includeExcerpts));
    }

    hits.sort(compareHitsDeterministically);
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

function theoryToDocuments(theory: Theory, language: Language): RetrievalDocument[] {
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

  const refs = theory.references ?? CATALOG_REFERENCES[theory.id] ?? [];
  refs.forEach((ref, idx) => {
    const refTitle = pickLocalized(language, ref.titleDe, ref.titleEn);
    const refNote = pickLocalized(language, ref.noteDe, ref.noteEn);
    docs.push({
      id: `ref:${theory.id}:${idx}`,
      entityId: theory.id,
      entityType: 'reference',
      title: refTitle,
      subtitle: [ref.publisher, ref.publishedYear].filter(Boolean).join(' · ') || theory.title,
      body: [refNote, ref.authors, ref.doi, theory.title].filter(Boolean).join(' '),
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

function authorToDocument(author: Author, language: Language): RetrievalDocument {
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

function mediaToDocument(item: MediaItem, language: Language): RetrievalDocument {
  return {
    id: item.id,
    entityId: item.id,
    entityType: 'media',
    title: item.title,
    subtitle: `${item.type} (${item.year})${item.factCheckVerdict ? ` · ${item.factCheckVerdict}` : ''}`,
    body: [pickLocalized(language, item.descriptionDe, item.descriptionEn), item.creator, String(item.year)]
      .filter(Boolean)
      .join(' '),
    tags: [...item.tags, ...item.relatedTheoryTags],
    aliases: [item.id, item.creator, item.type, ...(item.linkedAuthorIds ?? [])],
    link: `/media/${item.id}`,
    sourceUrl: item.sourceUrl,
  };
}

export interface CorpusSnapshot {
  language: Language;
  theories: readonly Theory[];
  authors: readonly Author[];
  media: readonly MediaItem[];
}

export function buildCorpusDocuments(snapshot: CorpusSnapshot): RetrievalDocument[] {
  const docs: RetrievalDocument[] = [];
  for (const theory of snapshot.theories) {
    docs.push(...theoryToDocuments(theory, snapshot.language));
  }
  for (const author of snapshot.authors) {
    docs.push(authorToDocument(author, snapshot.language));
  }
  for (const item of snapshot.media) {
    docs.push(mediaToDocument(item, snapshot.language));
  }
  return docs;
}

function computeCorpusFingerprint(snapshot: CorpusSnapshot): string {
  const theorySig = snapshot.theories
    .map((t) => `${t.id}:${t.lastEdited ?? 0}:${t.title.length}:${t.shortDescription.length}:${t.tags.length}`)
    .join('|');
  return `${snapshot.language}|t=${snapshot.theories.length}|a=${snapshot.authors.length}|m=${snapshot.media.length}|${theorySig}`;
}

const MAX_CACHED_INDICES = 4;
const indexCache = new Map<string, LocalRetrievalIndex>();

/** Retrieve or rebuild a fingerprint-validated offline BM25+ index (auto-invalidates on user edits/deletions). */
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

export interface SearchCatalogTaskInput {
  query: string;
  snapshot: CorpusSnapshot;
  options?: RetrievalSearchOptions;
}

function executeCatalogSearch(
  input: SearchCatalogTaskInput,
  includeExcerpts: boolean,
) {
  const index = getCachedRetrievalIndex(input.snapshot);
  const result = index.search(input.query, {
    ...input.options,
    includeExcerpts,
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
    execute: (input) => executeCatalogSearch(input, false),
  });

  registry.register<SearchCatalogTaskInput, RetrievalSearchResult>({
    taskId: 'searchCatalog',
    tier: 'advanced',
    ruleVersion: 'retrieval-bm25-plus-v1',
    maxInputChars: MAX_QUERY_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.query.length,
    execute: (input) => executeCatalogSearch(input, true),
  });
}

registerLocalRetrievalTasks(heuristicRegistry);
