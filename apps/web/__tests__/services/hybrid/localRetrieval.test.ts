import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTHORS_FULL, THEORIES_DE_FULL, THEORIES_EN_FULL } from '@/data/enriched';
import { MEDIA_ITEMS } from '@/constants';
import type { Theory } from '@/types';
import {
  clearRetrievalIndexCache,
  createHeuristicRegistry,
  createLocalRetrievalIndex,
  extractMatchedExcerpt,
  getCachedRetrievalIndex,
  normalizeSearchText,
  parseSearchQuery,
  registerLocalRetrievalTasks,
  validateHybridEnvelope,
  type CorpusSnapshot,
  type RetrievalSearchResult,
  type SearchCatalogTaskInput,
} from '@/services/hybrid';

function makeSnapshot(language: 'de' | 'en', extraTheories: Theory[] = []): CorpusSnapshot {
  const base = language === 'de' ? THEORIES_DE_FULL : THEORIES_EN_FULL;
  return {
    language,
    theories: [...base, ...extraTheories],
    authors: AUTHORS_FULL,
    media: MEDIA_ITEMS,
  };
}

describe('hybrid localRetrieval DE/EN BM25+ engine (#434)', () => {
  beforeEach(() => {
    clearRetrievalIndexCache();
  });

  it('normalizes German umlauts/eszett and parses quoted phrases cleanly', () => {
    expect(normalizeSearchText('Verschwörung & Straße')).toBe('verschworung & strasse');
    const parsed = parseSearchQuery('"Lunar Reconnaissance Orbiter" Apollo');
    expect(parsed.phrases).toEqual(['lunar reconnaissance orbiter']);
    expect(parsed.terms).toContain('apollo');
    expect(parsed.terms).toContain('lunar');
    expect(parsed.isEmpty).toBe(false);
  });

  it('finds German umlaut entries across native, digraph (ae/oe/ue), and stripped spellings', () => {
    const index = getCachedRetrievalIndex(makeSnapshot('de'));
    for (const q of ['Erich von Däniken', 'Erich von Daeniken', 'Erich von Daniken']) {
      const res = index.search(q, { entityTypes: ['author'] });
      expect(res.abstained).toBe(false);
      expect(res.hits[0]?.id).toBe('a18');
    }
  });

  it.each<[string, 'de' | 'en', string]>([
    ['Mondlandung Apollo', 'de', 't4'],
    ['Roswell 1947 New Mexico', 'de', 't17'],
    ['Area 51 U-2 OXCART CIA', 'en', 't42'],
    ['Tunguska 1908 Nature asteroid', 'en', 't55'],
    ['Matrix Wachowskis Simulation', 'en', 'm1'],
    ['t42', 'en', 't42'],
  ])('ranks golden query "%s" (%s) with expected entity %s in top 2', (query, lang, expectedEntityId) => {
    const index = getCachedRetrievalIndex(makeSnapshot(lang));
    const res = index.search(query, { limit: 5 });
    expect(res.abstained).toBe(false);
    expect(res.relevanceKind).toBe('lexical-bm25-plus');
    const topEntityIds = res.hits.slice(0, 2).map((hit) => hit.entityId);
    expect(topEntityIds).toContain(expectedEntityId);
  });

  it('supports quoted exact phrase matching with word boundaries and provenance metadata', () => {
    const index = getCachedRetrievalIndex(makeSnapshot('en'));
    const res = index.search('"Lunar Reconnaissance Orbiter"', { entityTypes: ['reference'] });
    const [top] = res.hits;

    expect(res.abstained).toBe(false);
    expect(top).toMatchObject({
      id: 'ref:t4:0',
      entityId: 't4',
      verificationStatus: 'PRIMARY',
      sourceUrl: 'https://svs.gsfc.nasa.gov/10818/',
      matchedPhrases: ['lunar reconnaissance orbiter'],
    });
    expect(top.excerpt.toLowerCase()).toContain('lunar reconnaissance orbiter');
    expect(res.limitations[0]).toMatch(/not a truth or credibility/i);
  });

  it('indexes reference subtitles and rejects partial-word quoted phrase matches', () => {
    const index = getCachedRetrievalIndex(makeSnapshot('en'));
    const natureRef = index.search('Nature', { entityTypes: ['reference'] });
    expect(natureRef.abstained).toBe(false);
    // Several sources appeared in Nature. The publisher is part of the subtitle only, so that must be what matched.
    const inNature = natureRef.hits.filter(({ subtitle }) => /\bNature\b/.test(subtitle));
    expect(inNature).toEqual(natureRef.hits.slice(0, inNature.length));
    expect(inNature.length).toBeGreaterThanOrEqual(3);
    expect(inNature.some(({ title, excerpt }) => !/nature/i.test(title + excerpt))).toBe(true);

    // Quoted phrase must match whole word boundaries, not inside "Reconnaissance"
    expect(index.search('"connaiss"', { entityTypes: ['reference'] }).abstained).toBe(true);
    expect(index.search('"definitely never appears anywhere in corpus"').abstained).toBe(true);
  });

  it('invalidates cached index immediately on theory, author, or media content changes', () => {
    const custom: Theory = {
      id: 'user-zephyr-1',
      title: 'Zephyr Quantum Almanac',
      shortDescription: 'Local draft investigating fictional Zephyr telemetry claim.',
      category: 'Modern Myths & Urban Legends',
      dangerLevel: 'Harmless',
      popularity: 10,
      tags: ['Zephyr', 'Draft'],
      isUserCreated: true,
      lastEdited: 1000,
    };

    const withDraft = getCachedRetrievalIndex(makeSnapshot('en', [custom]));
    expect(withDraft.search('Zephyr Quantum').hits[0]?.id).toBe('user-zephyr-1');

    const edited: Theory = { ...custom, title: 'Solstice Beacon Almanac', lastEdited: 2000 };
    const afterEdit = getCachedRetrievalIndex(makeSnapshot('en', [edited]));
    expect(afterEdit.search('Solstice Beacon').hits[0]?.id).toBe('user-zephyr-1');

    const afterDelete = getCachedRetrievalIndex(makeSnapshot('en', []));
    expect(afterDelete.search('Solstice Beacon').abstained).toBe(true);

    // Same entity counts & string lengths, different author content -> must invalidate cache
    const baseAuthor = AUTHORS_FULL[0];
    const snapAlpha: CorpusSnapshot = {
      language: 'en',
      theories: [],
      authors: [{ ...baseAuthor, id: 'a-swap', name: 'Alpha', bioEn: 'Researcher Alpha', bioDe: 'Alpha' }],
      media: [],
    };
    const snapBravo: CorpusSnapshot = {
      language: 'en',
      theories: [],
      authors: [{ ...baseAuthor, id: 'a-swap', name: 'Bravo', bioEn: 'Researcher Bravo', bioDe: 'Bravo' }],
      media: [],
    };
    expect(getCachedRetrievalIndex(snapAlpha).search('Alpha').hits[0]?.title).toBe('Alpha');
    expect(getCachedRetrievalIndex(snapBravo).search('Bravo').hits[0]?.title).toBe('Bravo');
    expect(getCachedRetrievalIndex(snapBravo).search('Alpha').abstained).toBe(true);
  });

  it('abstains honestly on empty queries, empty corpora, and unmatched out-of-domain queries', () => {
    const index = getCachedRetrievalIndex(makeSnapshot('en'));
    expect(index.search('   ').abstained).toBe(true);
    expect(index.search('xylophonograph99999').abstained).toBe(true);

    const emptyIndex = createLocalRetrievalIndex([]);
    const emptyRes = emptyIndex.search('Apollo');
    expect(emptyRes.abstained).toBe(true);
    expect(emptyRes.hits).toEqual([]);
    expect(emptyRes.limitations[0]).toMatch(/empty/i);
  });

  it('breaks equal-score ties deterministically by id ascending and bounds excerpts cleanly', () => {
    const index = createLocalRetrievalIndex([
      {
        id: 'doc-b',
        entityId: 'doc-b',
        entityType: 'theory',
        title: 'Identical Signal',
        subtitle: 'Test',
        body: 'Same exact lexical content here.',
        tags: [],
        aliases: [],
        link: '/archive/doc-b',
      },
      {
        id: 'doc-a',
        entityId: 'doc-a',
        entityType: 'theory',
        title: 'Identical Signal',
        subtitle: 'Test',
        body: 'Same exact lexical content here.',
        tags: [],
        aliases: [],
        link: '/archive/doc-a',
      },
    ]);

    const res = index.search('Identical Signal');
    expect(res.hits.map((h) => h.id)).toEqual(['doc-a', 'doc-b']);

    const longText = `${'prefix '.repeat(30)}target keyword${' suffix'.repeat(30)}`;
    const excerpt = extractMatchedExcerpt({
      body: longText,
      terms: ['target'],
      phrases: [],
      maxChars: 80,
    });
    expect(excerpt.length).toBeLessThanOrEqual(84);
    expect(excerpt).toContain('target keyword');
  });

  it('executes searchCatalog basic & advanced tiers via HeuristicRegistry with zero network calls', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const registry = createHeuristicRegistry();
    registerLocalRetrievalTasks(registry);

    const input: SearchCatalogTaskInput = {
      query: 'Area 51 U-2',
      snapshot: makeSnapshot('en'),
      options: { limit: 5 },
    };

    const adv = registry.run<SearchCatalogTaskInput, RetrievalSearchResult>(
      'searchCatalog',
      input,
      { language: 'en' },
      'advanced',
    );
    expect(adv.abstained).toBe(false);
    expect(adv.actualEngine).toBe('deterministic-heuristic');
    expect(adv.retrievalMode).toBe('local-lexical');
    expect(adv.tier).toBe('advanced');
    expect(adv.sourceIds).toContain('t42');
    expect(adv.data?.hits[0]?.excerpt.length).toBeGreaterThan(0);
    expect(validateHybridEnvelope(adv)).toEqual([]);

    const basic = registry.run<SearchCatalogTaskInput, RetrievalSearchResult>(
      'searchCatalog',
      input,
      { language: 'en' },
      'basic',
    );
    expect(basic.tier).toBe('basic');
    expect(basic.data?.hits[0]?.excerpt).toBe('');
    expect(validateHybridEnvelope(basic)).toEqual([]);

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
