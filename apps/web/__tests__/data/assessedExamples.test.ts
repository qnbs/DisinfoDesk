import { describe, expect, it } from 'vitest';
import { tierOf } from '@/components/dashboard/catalog';
import { assessedClaimsOf, CATALOG_ASSESSMENTS, documentedHarmOf, WORKED_EXAMPLE_IDS } from '@/data/assessments';
import { THEORIES_DE, THEORIES_EN } from '@/data/index';
import { MEDIA_ITEMS } from '@/data/media';
import { CATALOG_REFERENCES } from '@/data/references';
import { TheorySourceSchema } from '@/services/aiValidationSchemas';
import type { Theory } from '@/types';
import { checkBilingualClaimParity, validateTheoryAssessment } from '@/utils/claimAssessment';
import { evaluateTheoryEvidence } from '@/utils/evidenceRubric';

function hydrate(theory: Theory): Theory {
  return {
    ...theory,
    assessedClaims: assessedClaimsOf(theory) ? [...(assessedClaimsOf(theory) ?? [])] : undefined,
    documentedHarm: documentedHarmOf(theory),
  };
}

describe('Step 6.4 worked examples (MKUltra, Remote Viewing, JFK, Chemtrails)', () => {
  const hydratedDe = THEORIES_DE.map(hydrate);
  const hydratedEn = THEORIES_EN.map(hydrate);

  it('passes bilingual entryType and claim parity across the entire catalog', () => {
    expect(checkBilingualClaimParity(hydratedDe, hydratedEn)).toEqual([]);
  });

  it('passes ADR-0013 validation rules for every catalog entry in German and English', () => {
    for (const theory of [...hydratedDe, ...hydratedEn]) {
      expect(validateTheoryAssessment(theory), theory.id).toEqual([]);
    }
  });

  it('provides all four worked examples with distinct entry types and valid claim/harm sources', () => {
    const expectedTypes = {
      t79: 'documented_case',
      t15: 'true_core',
      t16: 'open_question',
      t2: 'without_evidence',
    } as const;

    for (const id of WORKED_EXAMPLE_IDS) {
      const de = hydratedDe.find((entry) => entry.id === id);
      const en = hydratedEn.find((entry) => entry.id === id);
      expect(de, `${id} (de)`).toBeDefined();
      expect(en, `${id} (en)`).toBeDefined();
      expect(de?.entryType).toBe(expectedTypes[id]);
      expect(en?.entryType).toBe(expectedTypes[id]);

      const claims = de?.assessedClaims ?? [];
      expect(claims.length, `${id} claim count`).toBeGreaterThanOrEqual(2);
      expect(claims.length, `${id} claim count`).toBeLessThanOrEqual(6);

      const refUrls = new Set((CATALOG_REFERENCES[id] ?? []).map((source) => source.url));
      for (const claim of claims) {
        expect(claim.textDe.trim().length).toBeGreaterThan(15);
        expect(claim.textEn.trim().length).toBeGreaterThan(15);
        expect(claim.reasonDe.trim().length).toBeGreaterThan(20);
        expect(claim.reasonEn.trim().length).toBeGreaterThan(20);
        expect(claim.wouldChangeDe.trim().length).toBeGreaterThan(15);
        expect(claim.wouldChangeEn.trim().length).toBeGreaterThan(15);
        for (const source of claim.sources) {
          expect(TheorySourceSchema.parse(source)).toEqual(source);
          expect(refUrls.has(source.url), `${id}/${claim.id} references ${source.url}`).toBe(true);
        }
      }
    }
  });

  it('keeps MKUltra (t79) without dangerLevel, excluded from Threats, with documented harm and separated evidence', () => {
    const mkDe = hydratedDe.find((entry) => entry.id === 't79')!;
    const mkEn = hydratedEn.find((entry) => entry.id === 't79')!;
    expect(mkDe.dangerLevel).toBeUndefined();
    expect(mkEn.dangerLevel).toBeUndefined();
    expect(tierOf(mkDe)).toBeNull();
    expect(tierOf(mkEn)).toBeNull();
    expect(mkDe.documentedHarm?.sources.length).toBeGreaterThanOrEqual(2);

    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t79, mkDe.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't79-c1')?.profile.posture).toBe('CONVERGENT_SUPPORT');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't79-c4')?.profile.posture).toBe('SINGLE_REFUTATION');

    const linkedMedia = MEDIA_ITEMS.filter((item) => item.theoryIds?.includes('t79')).map((item) => item.id);
    expect(linkedMedia).toEqual(expect.arrayContaining(['m43', 'm47', 'm56', 'm77', 'm96']));
  });

  it('separates Remote Viewing (t15) documented core from refuted operational utility without calling it competing evidence', () => {
    const rv = hydratedEn.find((entry) => entry.id === 't15')!;
    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t15, rv.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't15-c1')?.profile.posture).toBe('CONVERGENT_SUPPORT');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't15-c2')?.profile.posture).toBe('SINGLE_REFUTATION');
    expect(rv.assessedClaims?.map((claim) => claim.result)).toEqual([
      'documented',
      'refuted',
      'disputed',
      'unsupported',
    ]);
  });

  it('captures JFK (t16) agreed core, genuinely disputed second-gunman claim, withheld-records fact, and refuted agency plot', () => {
    const jfk = hydratedEn.find((entry) => entry.id === 't16')!;
    const results = jfk.assessedClaims?.map((claim) => claim.result);
    expect(results).toEqual(['documented', 'disputed', 'documented', 'refuted']);

    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t16, jfk.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't16-c1')?.profile.posture).toBe('CONVERGENT_SUPPORT');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't16-c2')?.profile.posture).toBe('COMPETING_EVIDENCE');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't16-c3')?.profile.posture).toBe('CONVERGENT_SUPPORT');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't16-c4')?.profile.posture).toBe('CONVERGENT_REFUTATION');
  });

  it('classifies Chemtrails (t2) as without_evidence with contradicting core sources and an unsupported embellishment', () => {
    const chem = hydratedEn.find((entry) => entry.id === 't2')!;
    const bibProfile = evaluateTheoryEvidence(CATALOG_REFERENCES.t2);
    expect(bibProfile.posture).toBe('CONVERGENT_REFUTATION');

    const profile = evaluateTheoryEvidence(CATALOG_REFERENCES.t2, chem.assessedClaims);
    expect(profile.posture).toBe('SEPARATED_BY_CLAIM');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't2-c1')?.profile.posture).toBe('CONVERGENT_REFUTATION');
    expect(profile.claimProfiles.find((entry) => entry.claimId === 't2-c2')?.profile.posture).toBe('CONVERGENT_REFUTATION');
    expect(chem.assessedClaims?.map((claim) => claim.result)).toEqual([
      'refuted',
      'refuted',
      'unsupported',
    ]);
  });

  it('keeps curated assessments out of startup Theory objects just like catalog references', () => {
    for (const id of Object.keys(CATALOG_ASSESSMENTS)) {
      const rawDe = THEORIES_DE.find((entry) => entry.id === id);
      const rawEn = THEORIES_EN.find((entry) => entry.id === id);
      expect(rawDe?.assessedClaims).toBeUndefined();
      expect(rawEn?.assessedClaims).toBeUndefined();
      expect(rawDe?.documentedHarm).toBeUndefined();
      expect(rawEn?.documentedHarm).toBeUndefined();
    }
  });
});
