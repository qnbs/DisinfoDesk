import type { SourceItem, SourceProvenance } from '@/types';
import { CATALOG_REFERENCES } from '@/data/references';

/**
 * Attribution rules for references attached to AI output (#147).
 *
 * A title or plausible citation produced by a model is a lead, not evidence that
 * the source exists. Only a page returned by a retrieval tool counts as RETRIEVED,
 * and even that says nothing about whether the page supports the claim.
 */

const MAX_TITLE_LENGTH = 300;

/** Accepts only absolute web URLs; everything else is treated as no URL at all. */
export function toWebUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:' ? value : undefined;
  } catch {
    return undefined;
  }
}

function readTitle(entry: unknown): string {
  const raw = typeof entry === 'string' ? entry : (entry as { title?: unknown } | null)?.title;
  return typeof raw === 'string' ? raw.trim().slice(0, MAX_TITLE_LENGTH) : '';
}

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const suggestion = (title: string): SourceItem => ({
  title,
  sourceType: 'UNKNOWN',
  provenance: 'SUGGESTED',
});

/** Titles named by a model. Any URL the model supplied is dropped, never linked. */
export function suggestedSources(raw: unknown, excludeTitles: string[] = []): SourceItem[] {
  const seen = new Set(excludeTitles);
  return asList(raw).flatMap((entry) => {
    const title = readTitle(entry);
    if (!title || seen.has(title)) return [];
    seen.add(title);
    return [suggestion(title)];
  });
}

/** Pages returned by a search/grounding tool. */
export function retrievedSources(pages: Array<{ title?: string; uri?: string }>): SourceItem[] {
  return pages.flatMap(({ title: rawTitle, uri }) => {
    const url = toWebUrl(uri);
    // A page without a title was retrieved all the same.
    const title = readTitle(rawTitle) || (url ? new URL(url).hostname : '');
    return title && url
      ? [{ title, url, sourceType: 'WEB' as const, provenance: 'RETRIEVED' as const }]
      : [];
  });
}

/** App-generated notices (e.g. "generated locally") that share the sources list. */
export function noticeSources(notices: string[]): SourceItem[] {
  return notices.map((title) => ({ title, sourceType: 'LOCAL', provenance: 'NOTICE' }));
}

/**
 * Provenance values a stored WEB entry may carry and still count as retrieved. Before
 * the field existed, only search grounding ever produced WEB entries.
 */
const RETRIEVED_OR_LEGACY: ReadonlySet<SourceProvenance | undefined> = new Set([undefined, 'RETRIEVED']);

function retrievedFromStore(title: string, source: Partial<SourceItem>): SourceItem | null {
  if (source.sourceType !== 'WEB' || !RETRIEVED_OR_LEGACY.has(source.provenance)) return null;
  const url = toWebUrl(source.url);
  if (!url) return null;
  const snippet = typeof source.snippet === 'string' ? { snippet: source.snippet } : {};
  return { title, url, ...snippet, sourceType: 'WEB', provenance: 'RETRIEVED' };
}

const BUNDLED_CURATED_URLS: ReadonlySet<string> = new Set(
  Object.values(CATALOG_REFERENCES).flatMap((refs) => refs.map((ref) => ref.url)),
);

function curatedFromStore(title: string, source: Partial<SourceItem>): SourceItem | null {
  if (source.provenance !== 'CURATED') return null;
  const url = toWebUrl(source.url);
  if (!url || !BUNDLED_CURATED_URLS.has(url)) return null;
  const snippet = typeof source.snippet === 'string' ? { snippet: source.snippet } : {};
  return { title, url, ...snippet, sourceType: 'WEB', provenance: 'CURATED' };
}

function normalizeEntry(entry: unknown): SourceItem[] {
  const title = readTitle(entry);
  if (!title) return [];
  const source = typeof entry === 'string' ? {} : (entry as Partial<SourceItem>);
  const curated = curatedFromStore(title, source);
  if (curated) return [curated];
  if (source.sourceType === 'LOCAL') return noticeSources([title]);
  return [retrievedFromStore(title, source) ?? suggestion(title)];
}

/**
 * Read-time classification of stored analyses, which may predate provenance. Stored
 * records are left untouched; anything that cannot be shown to have been retrieved is
 * presented as an unverified suggestion.
 */
export function normalizeSources(stored: unknown): SourceItem[] {
  return asList(stored).flatMap(normalizeEntry);
}

export interface ReportReference {
  title: string;
  url?: string;
  sourceType?: string;
  provenance?: SourceProvenance;
}

export function toReportReferences(stored: unknown): ReportReference[] {
  return normalizeSources(stored).map(({ title, url, sourceType, provenance }) => ({
    title, url, sourceType, provenance,
  }));
}

/** True only for entries a reader can follow up; absent provenance counts as unverified. */
export function isCheckableReference(ref: { provenance?: SourceProvenance }): boolean {
  return ref.provenance === 'RETRIEVED' || ref.provenance === 'CURATED';
}
