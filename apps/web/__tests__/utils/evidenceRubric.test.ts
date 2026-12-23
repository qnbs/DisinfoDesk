import { describe, expect, it } from 'vitest';
import { CATALOG_REFERENCES } from '@/data/references';
import type { SourceItem, TheorySource } from '@/types';
import { evaluateTheoryEvidence, partitionSourcesByProvenance } from '@/utils/evidenceRubric';

const makeSource = (overrides: Partial<TheorySource> = {}): TheorySource => ({
  url: 'https://example.org/record-1',
  titleDe: 'Example Record',
  titleEn: 'Example Record',
  publisher: 'Example Institute',
  verificationStatus: 'VERIFIED',
  kind: 'scholarly',
  claimRelation: 'refutes',
  ...overrides,
});

describe('evaluateTheoryEvidence (#144, #145, #153)', () => {
  it('treats missing curated references honestly without implying falsehood', () => {
    const profile = evaluateTheoryEvidence([]);
    expect(profile.posture).toBe('NO_CURATED_SOURCES');
    expect(profile.directness).toBe('UNASSESSED');
    expect(profile.independence).toBe('UNASSESSED');
    expect(profile.curatedCount).toBe(0);
    expect(profile.distinctOriginCount).toBe(0);
    expect(profile.absenceIsNotFalsity).toBe(true);
    expect(profile.updateTriggers).toContain('CURATION_PENDING');
  });

  it('flags single-source limitations even when the source is primary or scholarly', () => {
    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t2.slice(0, 1));
    expect(profile.posture).toBe('SINGLE_SOURCE');
    expect(profile.directness).toBe('PEER_REVIEWED');
    expect(profile.independence).toBe('SINGLE_ORIGIN_LIMIT');
    expect(profile.curatedCount).toBe(1);
    expect(profile.relationCounts.refutes).toBe(1);
    expect(profile.hasLimitationNotes).toBe(true);
    expect(profile.updateTriggers).toContain('INDEPENDENT_REPLICATION');
  });

  it('identifies competing scholarly findings on Younger Dryas (t11) without over-attributing Firestone to lost-civilization claims', () => {
    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t11);
    expect(profile.posture).toBe('COMPETING_EVIDENCE');
    expect(profile.directness).toBe('PEER_REVIEWED');
    expect(profile.independence).toBe('MULTIPLE_INDEPENDENT');
    expect(profile.curatedCount).toBe(3);
    expect(profile.distinctOriginCount).toBe(3);
    expect(profile.relationCounts.supports).toBe(0);
    expect(profile.relationCounts.contextualizes).toBe(2);
    expect(profile.relationCounts.refutes).toBe(1);
    expect(profile.hasContestedSources).toBe(true);
  });

  it('identifies competing official primary reports on JFK (t16)', () => {
    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t16);
    expect(profile.posture).toBe('COMPETING_EVIDENCE');
    expect(profile.directness).toBe('PRIMARY_RECORD');
    expect(profile.independence).toBe('MULTIPLE_INDEPENDENT');
    expect(profile.relationCounts.supports).toBe(1);
    expect(profile.relationCounts.refutes).toBe(1);
    expect(profile.hasContestedSources).toBe(true);
  });

  it('surfaces single-origin limitation when multiple sources share one publisher (circular/single-outlet guard)', () => {
    const profile = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Same Outlet', claimRelation: 'refutes' }),
      makeSource({ url: 'https://a.example/2', publisher: 'same outlet', claimRelation: 'refutes' }),
    ]);
    expect(profile.posture).toBe('CONVERGENT_EVIDENCE');
    expect(profile.distinctOriginCount).toBe(1);
    expect(profile.independence).toBe('SINGLE_ORIGIN_LIMIT');
    expect(profile.updateTriggers).toContain('INDEPENDENT_REPLICATION');
  });

  it('does not upgrade a single directional source to convergent when paired with leads or contextual sources', () => {
    const refutesPlusLead = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Archive B', claimRelation: 'lead' }),
    ]);
    expect(refutesPlusLead.posture).toBe('SINGLE_SOURCE');
    expect(refutesPlusLead.relationCounts.refutes).toBe(1);
    expect(refutesPlusLead.relationCounts.lead).toBe(1);

    const supportsPlusContext = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'supports' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Archive B', claimRelation: 'contextualizes' }),
      makeSource({ url: 'https://c.example/3', publisher: 'Press C', claimRelation: 'documents_narrative' }),
    ]);
    expect(supportsPlusContext.posture).toBe('SINGLE_SOURCE');

    const twoRefutesPlusLead = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Journal B', claimRelation: 'refutes' }),
      makeSource({ url: 'https://c.example/3', publisher: 'Archive C', claimRelation: 'lead' }),
    ]);
    expect(twoRefutesPlusLead.posture).toBe('CONVERGENT_EVIDENCE');
    expect(twoRefutesPlusLead.independence).toBe('MULTIPLE_INDEPENDENT');
  });

  it('distinguishes context-only documentation from evidential convergence', () => {
    const singleContext = evaluateTheoryEvidence(CATALOG_REFERENCES.t42);
    expect(singleContext.posture).toBe('CONTEXT_ONLY');

    const profile = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Archive A', kind: 'journalism', claimRelation: 'documents_narrative' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Archive B', kind: 'reference', claimRelation: 'contextualizes' }),
    ]);
    expect(profile.posture).toBe('CONTEXT_ONLY');
    expect(profile.directness).toBe('SECONDARY_ONLY');
    expect(profile.independence).toBe('MULTIPLE_INDEPENDENT');
  });
});

describe('partitionSourcesByProvenance (#147, #153)', () => {
  it('separates curated, retrieved, suggested, and app notice entries cleanly', () => {
    const items: SourceItem[] = [
      { title: 'Curated Study', url: 'https://example.org/c', sourceType: 'WEB', provenance: 'CURATED' },
      { title: 'Retrieved Page', url: 'https://example.org/r', sourceType: 'WEB', provenance: 'RETRIEVED' },
      { title: 'Unchecked Model Lead', sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
      { title: 'Legacy Untyped Entry' },
      { title: 'Deterministic Notice', sourceType: 'LOCAL', provenance: 'NOTICE' },
    ];
    const buckets = partitionSourcesByProvenance(items);
    expect(buckets.CURATED).toHaveLength(1);
    expect(buckets.RETRIEVED).toHaveLength(1);
    expect(buckets.SUGGESTED).toHaveLength(2);
    expect(buckets.NOTICE).toHaveLength(1);
  });
});
