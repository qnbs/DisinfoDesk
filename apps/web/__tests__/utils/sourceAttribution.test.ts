import { describe, expect, it } from 'vitest';
import type { SourceItem } from '@/types';
import {
  isCheckableReference,
  noticeSources,
  normalizeSources,
  suggestedSources,
  retrievedSources,
  toReportReferences,
} from '@/utils/sourceAttribution';
import de from '@/locales/de/detail.json';
import en from '@/locales/en/detail.json';

describe('sourceAttribution', () => {
  it('trims, bounds and de-duplicates suggested titles', () => {
    const result = suggestedSources(['  A  ', { title: 'A' }, 'B'.repeat(500), undefined], ['C']);
    expect(result.map((s) => s.title)).toEqual(['A', 'B'.repeat(300)]);
    expect(suggestedSources(['C'], ['C'])).toEqual([]);
    expect(suggestedSources('not an array')).toEqual([]);
  });

  it('keeps genuinely retrieved pages', () => {
    const page: SourceItem = { title: 'P', url: 'https://example.org', sourceType: 'WEB', provenance: 'RETRIEVED' };
    expect(normalizeSources([page])).toEqual([page]);
    // legacy grounded entries carried no provenance field
    expect(normalizeSources([{ title: 'P', url: 'https://example.org', sourceType: 'WEB' }])).toEqual([page]);
  });

  it.each([
    ['legacy ACADEMIC', { title: 'T', sourceType: 'ACADEMIC' }],
    ['ACADEMIC with a URL', { title: 'T', sourceType: 'ACADEMIC', url: 'https://example.org' }],
    ['RETRIEVED claim without URL', { title: 'T', sourceType: 'WEB', provenance: 'RETRIEVED' }],
    ['script URL', { title: 'T', sourceType: 'WEB', url: 'javascript:alert(1)' }],
    ['data URL', { title: 'T', sourceType: 'WEB', url: 'data:text/html,x' }],
    ['CURATED claim in stored AI output', { title: 'T', url: 'https://example.org', provenance: 'CURATED' }],
    ['unknown type', { title: 'T' }],
  ])('downgrades %s to an unlinked suggestion', (_label, stored) => {
    expect(normalizeSources([stored as SourceItem])).toEqual([
      { title: 'T', sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
    ]);
  });

  it('tolerates missing or corrupt stored lists and does not mutate input', () => {
    expect(normalizeSources(undefined)).toEqual([]);
    expect(normalizeSources('corrupt')).toEqual([]);
    expect(normalizeSources([null, 3, {}, { title: '' }])).toEqual([]);
    const stored: SourceItem[] = [{ title: 'T', sourceType: 'ACADEMIC' }];
    normalizeSources(stored);
    expect(stored).toEqual([{ title: 'T', sourceType: 'ACADEMIC' }]);
  });

  it('carries provenance into report references', () => {
    expect(toReportReferences([{ title: 'T', sourceType: 'ACADEMIC' }, ...noticeSources(['N'])])).toEqual([
      { title: 'T', url: undefined, sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
      { title: 'N', url: undefined, sourceType: 'LOCAL', provenance: 'NOTICE' },
    ]);
  });

  it('only retrieved or curated entries count as checkable references', () => {
    expect(isCheckableReference({ provenance: 'RETRIEVED' })).toBe(true);
    expect(isCheckableReference({ provenance: 'CURATED' })).toBe(true);
    expect(isCheckableReference({ provenance: 'SUGGESTED' })).toBe(false);
    expect(isCheckableReference({ provenance: 'NOTICE' })).toBe(false);
    expect(isCheckableReference({})).toBe(false);
  });

  it('has DE/EN labels for every provenance value', () => {
    expect(Object.keys(de.provenance).sort()).toEqual(Object.keys(en.provenance).sort());
    for (const key of ['RETRIEVED', 'SUGGESTED', 'CURATED', 'NOTICE'] as const) {
      expect(en.provenance[key]).toBeTruthy();
      expect(de.provenance[key]).toBeTruthy();
    }
  });

  it('lists a retrieved page without a title under its host', () => {
    expect(retrievedSources([{ uri: 'https://example.org/a' }, { title: ' ', uri: 'https://example.org/b' }, { title: 'No address' }])).toEqual([
      { title: 'example.org', url: 'https://example.org/a', sourceType: 'WEB', provenance: 'RETRIEVED' },
      { title: 'example.org', url: 'https://example.org/b', sourceType: 'WEB', provenance: 'RETRIEVED' },
    ]);
  });
});
