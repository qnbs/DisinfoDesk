import { describe, expect, it } from 'vitest';
import { tierOf } from '@/components/dashboard/catalog';
import { assessedClaimsOf, CATALOG_ASSESSMENTS, documentedHarmOf, WORKED_EXAMPLE_IDS } from '@/data/assessments';
import { THEORIES_DE, THEORIES_EN } from '@/data/index';
import { MEDIA_ITEMS } from '@/data/media';
import { CATALOG_REFERENCES } from '@/data/references';
import { TheorySourceSchema } from '@/services/aiValidationSchemas';
import type { Theory, TheoryClaim, TheoryEntryType } from '@/types';
import { checkBilingualClaimParity, validateTheoryAssessment } from '@/utils/claimAssessment';
import { evaluateTheoryEvidence, type EvidenceProfile } from '@/utils/evidenceRubric';

function hydrate(theory: Theory): Theory {
  const claims = assessedClaimsOf(theory);
  return {
    ...theory,
    assessedClaims: claims ? [...claims] : undefined,
    documentedHarm: documentedHarmOf(theory),
  };
}

function findEntry(entries: readonly Theory[], id: string): Theory {
  const match = entries.find((entry) => entry.id === id);
  expect(match, id).toBeDefined();
  return match!;
}

function postureOf(profile: EvidenceProfile, claimId: string) {
  return profile.claimProfiles.find((entry) => entry.claimId === claimId)?.profile.posture;
}

function assertClaimComplete(entryId: string, claim: TheoryClaim, refUrls: ReadonlySet<string>): void {
  expect(claim.textDe.trim().length).toBeGreaterThan(15);
  expect(claim.textEn.trim().length).toBeGreaterThan(15);
  expect(claim.reasonDe.trim().length).toBeGreaterThan(20);
  expect(claim.reasonEn.trim().length).toBeGreaterThan(20);
  expect(claim.wouldChangeDe.trim().length).toBeGreaterThan(15);
  expect(claim.wouldChangeEn.trim().length).toBeGreaterThan(15);
  for (const source of claim.sources) {
    expect(TheorySourceSchema.parse(source)).toEqual(source);
    expect(refUrls.has(source.url), `${entryId}/${claim.id} references ${source.url}`).toBe(true);
  }
}

const EXPECTED_TYPES: ReadonlyArray<readonly [string, TheoryEntryType]> = [
  ['t79', 'documented_case'],
  ['t15', 'true_core'],
  ['t16', 'open_question'],
  ['t2', 'without_evidence'],
];

describe('Step 6.4 worked examples (MKUltra, Remote Viewing, JFK, Chemtrails)', () => {
  const hydratedDe = THEORIES_DE.map(hydrate);
  const hydratedEn = THEORIES_EN.map(hydrate);

  it('passes bilingual entryType and claim parity across the entire catalog', () => {
    expect(checkBilingualClaimParity(hydratedDe, hydratedEn)).toEqual([]);
  });

  it('passes ADR-0013 validation rules for every catalog entry in German and English', () => {
    const violations = [...hydratedDe, ...hydratedEn].flatMap(validateTheoryAssessment);
    expect(violations).toEqual([]);
  });

  it.each(EXPECTED_TYPES)('validates worked example %s (%s) structure and sources', (id, expectedType) => {
    const de = findEntry(hydratedDe, id);
    const en = findEntry(hydratedEn, id);
    expect(de.entryType).toBe(expectedType);
    expect(en.entryType).toBe(expectedType);

    const claims = de.assessedClaims ?? [];
    expect(claims.length).toBeGreaterThanOrEqual(2);
    expect(claims.length).toBeLessThanOrEqual(6);

    const refUrls = new Set((CATALOG_REFERENCES[id] ?? []).map((source) => source.url));
    for (const claim of claims) assertClaimComplete(id, claim, refUrls);
  });

  it('keeps MKUltra (t79) without dangerLevel, excluded from Threats, with documented harm and separated evidence', () => {
    const mkDe = findEntry(hydratedDe, 't79');
    const mkEn = findEntry(hydratedEn, 't79');
    expect(mkDe.dangerLevel).toBeUndefined();
    expect(mkEn.dangerLevel).toBeUndefined();
    expect(tierOf(mkDe)).toBeNull();
    expect(tierOf(mkEn)).toBeNull();
    expect(mkDe.documentedHarm?.sources.length).toBeGreaterThanOrEqual(2);
    expect(mkDe.assessedClaims?.map((claim) => claim.result)).toEqual([
      'documented',
      'documented',
      'disputed',
      'unsupported',
    ]);

    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t79, mkDe.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(postureOf(profile, 't79-c1')).toBe('CONVERGENT_SUPPORT');
    expect(postureOf(profile, 't79-c4')).toBe('CONTEXT_ONLY');

    const linkedMedia = MEDIA_ITEMS.filter((item) => item.theoryIds?.includes('t79')).map((item) => item.id);
    expect(linkedMedia).toEqual(expect.arrayContaining(['m43', 'm47', 'm56', 'm77', 'm96']));
  });

  it('separates Remote Viewing (t15) documented core from refuted operational utility without calling it competing evidence', () => {
    const rv = findEntry(hydratedEn, 't15');
    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t15, rv.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(postureOf(profile, 't15-c1')).toBe('CONVERGENT_SUPPORT');
    expect(postureOf(profile, 't15-c2')).toBe('SINGLE_REFUTATION');
    expect(rv.assessedClaims?.map((claim) => claim.result)).toEqual([
      'documented',
      'refuted',
      'disputed',
      'unsupported',
    ]);
  });

  it('captures JFK (t16) agreed core, genuinely disputed second-gunman claim, withheld-records fact, and refuted agency plot', () => {
    const jfk = findEntry(hydratedEn, 't16');
    expect(jfk.assessedClaims?.map((claim) => claim.result)).toEqual([
      'documented',
      'disputed',
      'documented',
      'refuted',
    ]);

    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t16, jfk.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(postureOf(profile, 't16-c1')).toBe('CONVERGENT_SUPPORT');
    expect(postureOf(profile, 't16-c2')).toBe('COMPETING_EVIDENCE');
    expect(postureOf(profile, 't16-c3')).toBe('CONVERGENT_SUPPORT');
    expect(postureOf(profile, 't16-c4')).toBe('CONVERGENT_REFUTATION');
  });

  it('classifies Chemtrails (t2) as without_evidence with contradicting core sources and an unsupported embellishment', () => {
    const chem = findEntry(hydratedEn, 't2');
    expect(evaluateTheoryEvidence(CATALOG_REFERENCES.t2).posture).toBe('CONVERGENT_REFUTATION');

    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t2, chem.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(postureOf(profile, 't2-c1')).toBe('CONVERGENT_REFUTATION');
    expect(postureOf(profile, 't2-c2')).toBe('CONVERGENT_REFUTATION');
    expect(chem.assessedClaims?.map((claim) => claim.result)).toEqual([
      'refuted',
      'refuted',
      'unsupported',
    ]);
  });

  it('keeps curated assessments out of startup Theory objects just like catalog references', () => {
    expect([...WORKED_EXAMPLE_IDS].sort()).toEqual(Object.keys(CATALOG_ASSESSMENTS).sort());
    const rawEntries = Object.keys(CATALOG_ASSESSMENTS).flatMap((id) => [
      findEntry(THEORIES_DE, id),
      findEntry(THEORIES_EN, id),
    ]);
    for (const raw of rawEntries) {
      expect(raw.assessedClaims).toBeUndefined();
      expect(raw.documentedHarm).toBeUndefined();
    }
  });
});
