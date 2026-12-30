import { describe, expect, it } from 'vitest';
import { CATALOG_REFERENCES } from '@/data/references';
import type { SourceItem, TheoryClaim, TheorySource } from '@/types';
import {
  evaluateClaimEvidence,
  evaluateTheoryEvidence,
  partitionSourcesByProvenance,
} from '@/utils/evidenceRubric';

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

const makeClaim = (overrides: Partial<TheoryClaim> = {}): TheoryClaim => ({
  id: 'c1',
  role: 'core',
  textDe: 'Kernbehauptung',
  textEn: 'Core claim',
  result: 'documented',
  reasonDe: 'Durch zwei unabhängige Quellen belegt.',
  reasonEn: 'Documented by two independent sources.',
  wouldChangeDe: 'Neue Primärakten.',
  wouldChangeEn: 'New primary files.',
  checkedOn: '2026-12-25',
  sources: [
    makeSource({
      url: 'https://www.govinfo.gov/record-1',
      publisher: 'U.S. Senate',
      kind: 'official',
      claimRelation: 'supports',
    }),
    makeSource({
      url: 'https://www.justice.gov/record-2',
      publisher: 'U.S. Department of Justice',
      kind: 'primary',
      claimRelation: 'supports',
    }),
  ],
  ...overrides,
});

describe('evaluateTheoryEvidence (#144, #145, #153, #569)', () => {
  it('treats missing curated references honestly without implying falsehood', () => {
    const profile = evaluateTheoryEvidence([]);
    expect(profile.posture).toBe('NO_CURATED_SOURCES');
    expect(profile.directness).toBe('UNASSESSED');
    expect(profile.independence).toBe('UNASSESSED');
    expect(profile.curatedCount).toBe(0);
    expect(profile.distinctOriginCount).toBe(0);
    expect(profile.absenceIsNotFalsity).toBe(true);
    expect(profile.updateTriggers).toContain('CURATION_PENDING');
    expect(profile.claimProfiles).toEqual([]);
  });

  it('distinguishes single supporting vs single contradicting sources explicitly', () => {
    const refuting = evaluateTheoryEvidence(CATALOG_REFERENCES.t2.slice(0, 1));
    expect(refuting.posture).toBe('SINGLE_REFUTATION');
    expect(refuting.directness).toBe('PEER_REVIEWED');
    expect(refuting.independence).toBe('SINGLE_ORIGIN_LIMIT');
    expect(refuting.curatedCount).toBe(1);
    expect(refuting.relationCounts.refutes).toBe(1);
    expect(refuting.hasLimitationNotes).toBe(true);
    expect(refuting.updateTriggers).toContain('INDEPENDENT_REPLICATION');

    const supporting = evaluateTheoryEvidence([
      makeSource({ url: 'https://www.govinfo.gov/1', publisher: 'U.S. Senate', kind: 'official', claimRelation: 'supports' }),
    ]);
    expect(supporting.posture).toBe('SINGLE_SUPPORT');
    expect(supporting.relationCounts.supports).toBe(1);
  });

  it('separates convergent supporting sources from convergent contradicting sources (#569)', () => {
    const supporting = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Archive A', kind: 'official', claimRelation: 'supports' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Archive B', kind: 'primary', claimRelation: 'supports' }),
    ]);
    expect(supporting.posture).toBe('CONVERGENT_SUPPORT');
    expect(supporting.independence).toBe('MULTIPLE_INDEPENDENT');

    const refuting = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Journal B', claimRelation: 'refutes' }),
    ]);
    expect(refuting.posture).toBe('CONVERGENT_REFUTATION');
    expect(refuting.independence).toBe('MULTIPLE_INDEPENDENT');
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

  it('identifies competing official primary reports on JFK (t16) when evaluated without claim separation', () => {
    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t16);
    expect(profile.posture).toBe('COMPETING_EVIDENCE');
    expect(profile.directness).toBe('PRIMARY_RECORD');
    expect(profile.independence).toBe('MULTIPLE_INDEPENDENT');
    expect(profile.relationCounts.supports).toBe(1);
    expect(profile.relationCounts.refutes).toBe(1);
    expect(profile.hasContestedSources).toBe(true);
  });

  it('calculates evidence per claim so a documented core + refuted embellishment is never competing findings (#569)', () => {
    const core = makeClaim({ id: 'core-1', role: 'core', result: 'documented' });
    const embellishment = makeClaim({
      id: 'emb-1',
      role: 'embellishment',
      result: 'refuted',
      sources: [
        makeSource({ url: 'https://journal-a.example/ref1', publisher: 'Journal A', claimRelation: 'refutes' }),
        makeSource({ url: 'https://journal-b.example/ref2', publisher: 'Journal B', claimRelation: 'refutes' }),
      ],
    });

    const coreEval = evaluateClaimEvidence(core);
    expect(coreEval.profile.posture).toBe('CONVERGENT_SUPPORT');

    const embEval = evaluateClaimEvidence(embellishment);
    expect(embEval.profile.posture).toBe('CONVERGENT_REFUTATION');

    const overall = evaluateTheoryEvidence([], [core, embellishment]);
    expect(overall.posture).toBe('SEPARATED_BY_CLAIM');
    expect(overall.posture).not.toBe('COMPETING_EVIDENCE');
    expect(overall.claimProfiles).toHaveLength(2);
    expect(overall.claimProfiles[0].profile.posture).toBe('CONVERGENT_SUPPORT');
    expect(overall.claimProfiles[1].profile.posture).toBe('CONVERGENT_REFUTATION');
  });

  it('preserves NO_CURATED_SOURCES and CURATION_PENDING when all assessed claims lack sources', () => {
    const pendingClaim = makeClaim({ id: 'p1', result: 'pending', sources: [] });
    const profile = evaluateTheoryEvidence([], [pendingClaim]);
    expect(profile.posture).toBe('NO_CURATED_SOURCES');
    expect(profile.curatedCount).toBe(0);
    expect(profile.updateTriggers).toContain('CURATION_PENDING');
    expect(profile.claimProfiles).toHaveLength(1);
  });

  it('keeps distinct relations for shared URLs, case-sensitive URL paths, and order-independent publisher counts', () => {
    const sharedUrl = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12345/';
    const c1 = makeClaim({
      id: 'c-support',
      sources: [
        makeSource({ url: 'https://pmc.ncbi.nlm.nih.gov/articles/Unnamed', publisher: undefined, claimRelation: 'supports' }),
        makeSource({ url: sharedUrl, publisher: 'Journal A', claimRelation: 'supports' }),
        makeSource({ url: 'https://pmc.ncbi.nlm.nih.gov/articles/pmc12345/', publisher: 'Journal B', claimRelation: 'supports' }),
      ],
    });
    const c2 = makeClaim({
      id: 'c-refute',
      role: 'embellishment',
      result: 'refuted',
      sources: [
        makeSource({ url: sharedUrl, publisher: 'Journal A', claimRelation: 'refutes' }),
      ],
    });

    const profile = evaluateTheoryEvidence([], [c1, c2]);
    expect(profile.distinctOriginCount).toBe(2);
    expect(profile.curatedCount).toBe(3);
    expect(profile.relationCounts.supports).toBe(3);
    expect(profile.relationCounts.refutes).toBe(1);
  });

  it('surfaces single-origin limitation when multiple sources share one publisher (circular/single-outlet guard)', () => {
    const profile = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Same Outlet', claimRelation: 'refutes' }),
      makeSource({ url: 'https://a.example/2', publisher: 'same outlet', claimRelation: 'refutes' }),
    ]);
    expect(profile.posture).toBe('CONVERGENT_REFUTATION');
    expect(profile.distinctOriginCount).toBe(1);
    expect(profile.independence).toBe('SINGLE_ORIGIN_LIMIT');
    expect(profile.updateTriggers).toContain('INDEPENDENT_REPLICATION');
  });

  it('does not upgrade a single directional source to convergent when paired with leads or contextual sources', () => {
    const refutesPlusLead = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Archive B', claimRelation: 'lead' }),
    ]);
    expect(refutesPlusLead.posture).toBe('SINGLE_REFUTATION');
    expect(refutesPlusLead.relationCounts.refutes).toBe(1);
    expect(refutesPlusLead.relationCounts.lead).toBe(1);

    const supportsPlusContext = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'supports' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Archive B', claimRelation: 'contextualizes' }),
      makeSource({ url: 'https://c.example/3', publisher: 'Press C', claimRelation: 'documents_narrative' }),
    ]);
    expect(supportsPlusContext.posture).toBe('SINGLE_SUPPORT');

    const twoRefutesPlusLead = evaluateTheoryEvidence([
      makeSource({ url: 'https://a.example/1', publisher: 'Journal A', claimRelation: 'refutes' }),
      makeSource({ url: 'https://b.example/2', publisher: 'Journal B', claimRelation: 'refutes' }),
      makeSource({ url: 'https://c.example/3', publisher: 'Archive C', claimRelation: 'lead' }),
    ]);
    expect(twoRefutesPlusLead.posture).toBe('CONVERGENT_REFUTATION');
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
