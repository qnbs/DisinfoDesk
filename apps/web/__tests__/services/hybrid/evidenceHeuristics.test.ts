import { describe, expect, it, vi } from 'vitest';
import { AUTHORS_FULL, THEORIES_EN_FULL } from '@/data/enriched';
import { CATALOG_REFERENCES } from '@/data/references';
import { MEDIA_ITEMS } from '@/constants';
import { normalizeSources } from '@/utils/sourceAttribution';
import type { Theory } from '@/types';
import {
  assessTheoryOffline,
  createHeuristicRegistry,
  extractStructuralSignals,
  offlineAssessmentToTheoryDetail,
  registerEvidenceHeuristicTasks,
  validateHybridEnvelope,
  type CorpusSnapshot,
  type OfflineAssessmentInput,
  type OfflineClaimAssessment,
} from '@/services/hybrid';

function getCatalogTheory(id: string): Theory {
  const found = THEORIES_EN_FULL.find((t) => t.id === id);
  if (!found) throw new Error(`Missing catalog theory ${id}`);
  return found;
}

function makeEnSnapshot(): CorpusSnapshot {
  return {
    language: 'en',
    theories: THEORIES_EN_FULL,
    authors: AUTHORS_FULL,
    media: MEDIA_ITEMS,
  };
}

describe('hybrid evidenceHeuristics (#435, #152, #444)', () => {
  it('extracts claims, dates, quantities, and citations without altering assessment for emotional tone', () => {
    const neutral: Theory = {
      id: 'tone-test-1',
      title: 'Apollo 11 landing claim',
      shortDescription:
        'In 1969 the mission released 20 tons of hardware. Reference: https://svs.gsfc.nasa.gov/10818/',
      category: 'Pseudoscience',
      dangerLevel: 'Harmless',
      popularity: 10,
      tags: ['Apollo'],
    };
    const emphatic: Theory = {
      ...neutral,
      title: 'APOLLO 11 LANDING CLAIM!!!',
      shortDescription:
        'IN 1969 THE MISSION RELEASED 20 TONS OF HARDWARE!!! REFERENCE: https://svs.gsfc.nasa.gov/10818/!!!',
    };

    const neutralResult = assessTheoryOffline({ theory: neutral, language: 'en' });
    const emphaticResult = assessTheoryOffline({ theory: emphatic, language: 'en' });

    expect(neutralResult.signals.years).toEqual(['1969']);
    expect(neutralResult.signals.explicitCitations).toEqual(['https://svs.gsfc.nasa.gov/10818/']);
    expect(emphaticResult.signals.explicitCitations).toEqual(neutralResult.signals.explicitCitations);
    expect(emphaticResult.signals.years).toEqual(neutralResult.signals.years);
    expect(emphaticResult.signals.quantities).toEqual(neutralResult.signals.quantities);
    expect(emphaticResult.evidenceTier).toBe(neutralResult.evidenceTier);
    expect(emphaticResult.abstained).toBe(neutralResult.abstained);
    expect(emphaticResult.matchedSources).toEqual(neutralResult.matchedSources);
    expect(emphaticResult.signals.extractedClaims).toHaveLength(neutralResult.signals.extractedClaims.length);
    // Original source casing is intentionally retained for display while claim identity is case-insensitive.
    expect(emphaticResult.signals.extractedClaims.map((c) => c.toLowerCase())).toEqual(
      neutralResult.signals.extractedClaims.map((c) => c.toLowerCase()),
    );
  });

  it('preserves newline-separated claims without periods and strips trailing punctuation from citations', () => {
    const signals = extractStructuralSignals({
      text: 'First claim about 1969 telemetry tapes\nSecond claim citing https://svs.gsfc.nasa.gov/10818/!!!',
    });

    expect(signals.extractedClaims).toHaveLength(2);
    expect(signals.extractedClaims[0]).toBe('First claim about 1969 telemetry tapes');
    expect(signals.extractedClaims[1]).toContain('Second claim citing');
    expect(signals.explicitCitations).toEqual(['https://svs.gsfc.nasa.gov/10818/']);
  });

  it('never fabricates URLs and preserves strict CURATED/NOTICE provenance on bundled records', () => {
    const t4 = getCatalogTheory('t4');
    const assessment = assessTheoryOffline({
      theory: t4,
      language: 'en',
      snapshot: makeEnSnapshot(),
      includeRelatedRetrieval: true,
    });

    expect(assessment.recordId).toBe('t4');
    expect(assessment.hasCuratedEvidence).toBe(true);
    expect(assessment.evidenceTier).toBe('LIMITED');

    const bundledUrls = new Set(
      Object.values(CATALOG_REFERENCES).flatMap((refs) => refs.map((r) => r.url)),
    );
    for (const source of assessment.matchedSources) {
      expect(source.provenance).toBe('CURATED');
      if (source.url) expect(bundledUrls.has(source.url)).toBe(true);
    }

    const detail = offlineAssessmentToTheoryDetail({ theory: t4, assessment, language: 'en' });
    expect(detail.sources.at(-1)?.provenance).toBe('NOTICE');
    expect(detail.evidenceTier).toBe('LIMITED');
    // The stored source refutes the claim, so it must not appear under what speaks for it.
    expect(detail.evidenceFor).toBe('The archive classifies none of its sources as supporting the claims.');
    expect(detail.debunking).toContain('as refuting: New LRO Images Offer Sharper Views');
    // The same for a record that leaves its sources to the catalog.
    const bare = offlineAssessmentToTheoryDetail({ theory: { ...t4, references: undefined }, assessment, language: 'en' });
    expect(bare.debunking).toBe(detail.debunking);

    const normalized = normalizeSources(detail.sources);
    expect(normalized[0]).toMatchObject({
      provenance: 'CURATED',
      sourceType: 'WEB',
      url: 'https://svs.gsfc.nasa.gov/10818/',
    });
    expect(normalized.at(-1)?.provenance).toBe('NOTICE');
  });

  it('binds strictly to recordId and revision and rejects stale cross-record conversion (#380)', () => {
    const t4 = getCatalogTheory('t4');
    const t8 = getCatalogTheory('t8');

    const first = assessTheoryOffline({ theory: { ...t4, lastEdited: 101 }, language: 'en' });
    const second = assessTheoryOffline({ theory: { ...t8, lastEdited: 202 }, language: 'en' });

    const hostnames = second.matchedSources
      .map((s) => (s.url ? new URL(s.url).hostname : null))
      .filter((host): host is string => host !== null);

    expect(first.recordId).toBe('t4');
    expect(first.recordRevision).toBe(101);
    expect(second.recordId).toBe('t8');
    expect(second.recordRevision).toBe(202);
    expect(hostnames).not.toContain('svs.gsfc.nasa.gov');
    expect(hostnames).toContain('www.nationalgeographic.com');

    expect(() =>
      offlineAssessmentToTheoryDetail({ theory: { ...t8, lastEdited: 202 }, assessment: first, language: 'en' }),
    ).toThrow(/STALE_ASSESSMENT_MISMATCH/);
    expect(() =>
      offlineAssessmentToTheoryDetail({ theory: { ...t4, lastEdited: 999 }, assessment: first, language: 'en' }),
    ).toThrow(/STALE_ASSESSMENT_MISMATCH/);
  });

  it('does not upgrade INSUFFICIENT to LIMITED from related lexical hits of other records', () => {
    const draftWithoutRefs: Theory = {
      id: 'user-draft-apollo-unreferenced',
      title: 'Apollo 11 Lunar Reconnaissance Orbiter note',
      shortDescription: 'Unreferenced user draft mentioning Apollo landing sites.',
      category: 'Modern Myths & Urban Legends',
      dangerLevel: 'Harmless',
      popularity: 5,
      tags: ['Apollo', 'NASA'],
      isUserCreated: true,
    };

    const result = assessTheoryOffline({
      theory: draftWithoutRefs,
      language: 'en',
      snapshot: makeEnSnapshot(),
      includeRelatedRetrieval: true,
    });

    expect(result.relatedHits.length).toBeGreaterThan(0);
    expect(result.directReferenceCount).toBe(0);
    expect(result.hasCuratedEvidence).toBe(false);
    expect(result.evidenceTier).toBe('INSUFFICIENT');
    expect(result.matchedSources).toEqual([]);
  });

  it('returns INSUFFICIENT and concrete verification checklist for unbacked or sarcastic/negated claims', () => {
    const unbacked: Theory = {
      id: 'draft-unbacked-1',
      title: 'Unverified satellite claim',
      shortDescription:
        'Clearly nobody could possibly believe that a 1998 relay lost 40% signal overnight without evidence.',
      category: 'Modern Myths & Urban Legends',
      dangerLevel: 'Harmless',
      popularity: 1,
      tags: ['Unverified'],
    };

    const enResult = assessTheoryOffline({ theory: unbacked, language: 'en' });
    const deResult = assessTheoryOffline({ theory: unbacked, language: 'de' });

    expect(enResult.hasCuratedEvidence).toBe(false);
    expect(enResult.evidenceTier).toBe('INSUFFICIENT');
    expect(enResult.matchedSources).toEqual([]);
    expect(enResult.signals.quantities).toContain('40%');
    expect(enResult.verificationChecklist.length).toBeGreaterThanOrEqual(4);
    expect(deResult.evidenceTier).toBe('INSUFFICIENT');
    expect(deResult.verificationChecklist.length).toBe(enResult.verificationChecklist.length);
  });

  it('extracts DOI citations cleanly and abstains when input text has zero claims and zero evidence', () => {
    const signals = extractStructuralSignals({
      text: 'See Nature 1993 paper doi 10.1038/361040a0 reporting 10 megatons.',
    });
    expect(signals.explicitCitations).toContain('10.1038/361040a0');
    expect(signals.years).toContain('1993');
    expect(signals.quantities).toContain('10 megatons');

    const emptyTheory: Theory = {
      id: 'empty-1',
      title: 'Hi',
      shortDescription: '',
      category: 'Test',
      dangerLevel: 'Harmless',
      popularity: 0,
      tags: [],
    };
    const emptyRes = assessTheoryOffline({ theory: emptyTheory, language: 'en' });
    expect(emptyRes.abstained).toBe(true);
    expect(emptyRes.evidenceTier).toBe('INSUFFICIENT');
  });

  it('executes analyzeTheory basic & advanced tiers via HeuristicRegistry with zero network calls', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const registry = createHeuristicRegistry();
    registerEvidenceHeuristicTasks(registry);

    const input: OfflineAssessmentInput = {
      theory: getCatalogTheory('t55'),
      language: 'en',
      snapshot: makeEnSnapshot(),
    };

    const basic = registry.run<OfflineAssessmentInput, OfflineClaimAssessment>(
      'analyzeTheory',
      input,
      { language: 'en' },
      'basic',
    );
    expect(basic.abstained).toBe(false);
    expect(basic.tier).toBe('basic');
    expect(basic.retrievalMode).toBe('curated-catalog');
    expect(basic.sourceIds).toContain('t55');
    expect(validateHybridEnvelope(basic)).toEqual([]);

    const adv = registry.run<OfflineAssessmentInput, OfflineClaimAssessment>(
      'analyzeTheory',
      input,
      { language: 'en' },
      'advanced',
    );
    expect(adv.tier).toBe('advanced');
    expect(adv.retrievalMode).toBe('local-lexical');
    expect(validateHybridEnvelope(adv)).toEqual([]);

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
