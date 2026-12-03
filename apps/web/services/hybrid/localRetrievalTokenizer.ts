/**
 * Pure bilingual (DE/EN) tokenization, German umlaut/eszett folding,
 * quoted-phrase parsing, and bounded excerpt extraction for offline retrieval (#434).
 */

export const MAX_QUERY_CHARS = 512;

const DE_EN_STOPWORDS: ReadonlySet<string> = new Set([
  // German
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einer', 'einem', 'einen', 'eines',
  'und', 'oder', 'aber', 'ist', 'sind', 'war', 'waren', 'wird', 'werden', 'hat', 'haben',
  'von', 'vom', 'zu', 'zum', 'zur', 'im', 'in', 'am', 'an', 'auf', 'mit', 'fuer', 'fur',
  'aus', 'bei', 'nach', 'ueber', 'uber', 'unter', 'vor', 'als', 'auch', 'nicht', 'nur',
  'sich', 'wie', 'was', 'wer', 'wo', 'es', 'er', 'sie', 'wir', 'ihr', 'man', 'dass', 'so',
  // English
  'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'of', 'to', 'in', 'on', 'at', 'by', 'for',
  'with', 'about', 'from', 'into', 'over', 'after', 'not', 'no', 'this', 'that', 'these',
  'those', 'it', 'its', 'they', 'their', 'we', 'our', 'you', 'your', 'as', 'if', 'so',
]);

const UMLAUT_PATTERN = /[äöü]/;
const TOKEN_SPLIT_PATTERN = /[^\p{L}\p{N}]+/gu;

/** Lowercase, fold ß -> ss, and strip Unicode combining diacritics (NFD). */
export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Expand German umlauts to ASCII digraphs (ä->ae, ö->oe, ü->ue) for recall across spellings. */
function foldGermanDigraphs(rawLower: string): string {
  return rawLower
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function splitRawWords(raw: string): string[] {
  return raw
    .toLowerCase()
    .split(TOKEN_SPLIT_PATTERN)
    .filter((word) => word.length > 0);
}

/**
 * Tokenize text for indexing: emits base NFD tokens plus German digraph variants
 * (e.g. "Däniken" -> ["daniken", "daeniken"]) without corrupting English words.
 */
export function tokenizeForIndex(raw: string): string[] {
  const tokens: string[] = [];
  for (const word of splitRawWords(raw)) {
    const base = normalizeSearchText(word);
    if (base.length >= 2) tokens.push(base);
    if (UMLAUT_PATTERN.test(word)) {
      const digraph = foldGermanDigraphs(word);
      if (digraph.length >= 2 && digraph !== base) tokens.push(digraph);
    }
  }
  return tokens;
}

/** Tokenize query terms, dropping DE/EN stopwords only when meaningful terms remain. */
export function tokenizeQueryTerms(raw: string): string[] {
  const all = splitRawWords(raw)
    .map(normalizeSearchText)
    .filter((token) => token.length >= 2);
  const meaningful = all.filter((token) => !DE_EN_STOPWORDS.has(token));
  return meaningful.length > 0 ? meaningful : all;
}

export interface ParsedSearchQuery {
  rawTrimmed: string;
  normalizedFull: string;
  terms: string[];
  phrases: string[];
  isEmpty: boolean;
}

/** Parse a user query into normalized terms and quoted exact phrases within safe length bounds. */
export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const rawTrimmed = rawQuery.slice(0, MAX_QUERY_CHARS).trim();
  if (!rawTrimmed) {
    return { rawTrimmed: '', normalizedFull: '', terms: [], phrases: [], isEmpty: true };
  }

  const phrases: string[] = [];
  const remainder = rawTrimmed.replace(/"([^"]+)"/g, (_, inner: string) => {
    const normalizedPhrase = normalizeSearchText(inner).replace(/\s+/g, ' ').trim();
    if (normalizedPhrase.length >= 2) phrases.push(normalizedPhrase);
    return ' ';
  });

  const phraseTerms = phrases.flatMap((phrase) => tokenizeQueryTerms(phrase));
  const bareTerms = tokenizeQueryTerms(remainder);
  const terms = Array.from(new Set([...bareTerms, ...phraseTerms]));

  return {
    rawTrimmed,
    normalizedFull: normalizeSearchText(rawTrimmed).replace(/\s+/g, ' ').trim(),
    terms,
    phrases,
    isEmpty: terms.length === 0 && phrases.length === 0,
  };
}

function findBestMatchOffset(normalizedBody: string, needles: readonly string[]): number {
  for (const needle of needles) {
    if (!needle) continue;
    const idx = normalizedBody.indexOf(needle);
    if (idx >= 0) return idx;
  }
  return -1;
}

/** Extract a bounded excerpt directly from source text centered on the first matched phrase/term. */
export function extractMatchedExcerpt(
  body: string,
  terms: readonly string[],
  phrases: readonly string[],
  maxChars = 180,
): string {
  const compact = body.replace(/\s+/g, ' ').trim();
  if (compact.length <= maxChars) return compact;

  const normalized = normalizeSearchText(compact);
  const hitIndex = findBestMatchOffset(normalized, [...phrases, ...terms]);
  if (hitIndex < 0) return `${compact.slice(0, maxChars - 1).trimEnd()}…`;

  const half = Math.floor(maxChars / 2);
  const start = Math.max(0, hitIndex - half);
  const end = Math.min(compact.length, start + maxChars);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < compact.length ? '…' : '';
  return `${prefix}${compact.slice(start, end).trim()}${suffix}`;
}
