import { describe, expect, it } from 'vitest';
import { archiveStats, dangerBadgeClass, isSevere } from '@/components/archive/archiveStats';
import { globeEntries, tierOf, tiersOf } from '@/components/dashboard/catalog';
import { TheoryClaimSchema, TheoryV2Schema } from '@/services/aiValidationSchemas';
import { TheoryImportSchema, TheorySchema } from '@/types/schemas';
import type { Theory, TheoryClaim, TheorySource } from '@/types';
import {
  DEFAULT_CLAIM_RESULT,
  checkBilingualClaimParity,
  checkEntryTypeConsistency,
  validateClaimEvidence,
  validateTheoryAssessment,
} from '@/utils/claimAssessment';

const officialSource = (overrides: Partial<TheorySource> = {}): TheorySource => ({
  url: 'https://www.govinfo.gov/app/details/CHRG-95shrg96408O/context',
  titleDe: 'Project MKULTRA Senate Hearing (1977)',
  titleEn: 'Project MKULTRA Senate Hearing (1977)',
  publisher: 'U.S. Senate Select Committee on Intelligence',
  publishedYear: 1977,
  kind: 'official',
  claimRelation: 'supports',
  verificationStatus: 'PRIMARY',
  checkedOn: '2026-12-25',
  ...overrides,
});

const secondarySource = (overrides: Partial<TheorySource> = {}): TheorySource => ({
  url: 'https://www.theguardian.com/us-news/2019/sep/06/from-mind-control-to-murder-how-a-deadly-fall-revealed-the-cias-darkest-secrets',
  titleDe: 'The Guardian: CIA mind-control records',
  titleEn: 'The Guardian: CIA mind-control records',
  publisher: 'The Guardian',
  publishedYear: 2019,
  kind: 'journalism',
  claimRelation: 'supports',
  verificationStatus: 'VERIFIED',
  checkedOn: '2026-12-25',
  ...overrides,
});

const baseClaim = (overrides: Partial<TheoryClaim> = {}): TheoryClaim => ({
  id: 'c1',
  textDe: 'Die CIA betrieb das Geheimprogramm MKUltra.',
  textEn: 'The CIA operated the covert MKUltra program.',
  role: 'core',
  result: 'documented',
  sources: [officialSource(), secondarySource()],
  reasonDe: 'Belegt durch Senatsanhörungen 1977 und unabhängige Berichterstattung.',
  reasonEn: 'Documented by 1977 Senate hearings and independent journalism.',
  checkedOn: '2026-12-25',
  wouldChangeDe: 'Widerlegung der amtlichen Senatsakten.',
  wouldChangeEn: 'Refutation of the official Senate hearing records.',
  ...overrides,
});

const baseTheory = (overrides: Partial<Theory> = {}): Theory => ({
  id: 't-example',
  title: 'Example Entry',
  shortDescription: 'Neutral description of the topic.',
  category: 'Historical',
  tags: ['History'],
  ...overrides,
});

describe('Step 6.2 claim model, schema and rules (ADR-0013, #146, #153, #569)', () => {
  it('defaults omitted claim results to pending and never refutes by default', () => {
    expect(DEFAULT_CLAIM_RESULT).toBe('pending');
    const parsed = TheoryClaimSchema.parse({
      id: 'c-pending',
      textDe: 'Eine noch ungeprüfte Teilbehauptung.',
      textEn: 'An unassessed single claim.',
      role: 'core',
      reasonDe: 'Prüfung steht aus.',
      reasonEn: 'Assessment pending.',
      wouldChangeDe: 'Vorlage geprüfter Quellen.',
      wouldChangeEn: 'Review of verified sources.',
    });
    expect(parsed.result).toBe('pending');
    expect(parsed.sources).toEqual([]);
  });

  it('enforces >= 2 distinct publishers and >= 1 primary/official source for documented claims', () => {
    expect(TheoryClaimSchema.safeParse(baseClaim()).success).toBe(true);
    expect(validateClaimEvidence(baseClaim())).toEqual([]);

    // Fails with only one publisher (even if two URLs from same publisher)
    const singlePublisher = baseClaim({
      sources: [
        officialSource({ url: 'https://www.govinfo.gov/a', publisher: 'U.S. Senate' }),
        officialSource({ url: 'https://www.govinfo.gov/b', publisher: 'u.s. senate' }),
      ],
    });
    expect(TheoryClaimSchema.safeParse(singlePublisher).success).toBe(false);
    expect(validateClaimEvidence(singlePublisher).join(' ')).toContain('two distinct publishers');

    // Fails when one URL has a publisher and another URL from the same host omits publisher
    const sameHostMissingPublisher = baseClaim({
      sources: [
        officialSource({ url: 'https://www.govinfo.gov/a', publisher: 'GovInfo' }),
        officialSource({ url: 'https://www.govinfo.gov/b', publisher: undefined }),
      ],
    });
    expect(TheoryClaimSchema.safeParse(sameHostMissingPublisher).success).toBe(false);
    expect(validateClaimEvidence(sameHostMissingPublisher).join(' ')).toContain('two distinct publishers');

    // Fails when two distinct publishers have no primary or official record
    const secondaryOnly = baseClaim({
      sources: [
        secondarySource({ publisher: 'The Guardian' }),
        secondarySource({ url: 'https://www.bbc.com/example', publisher: 'BBC' }),
      ],
    });
    expect(TheoryClaimSchema.safeParse(secondaryOnly).success).toBe(false);
    expect(validateClaimEvidence(secondaryOnly).join(' ')).toContain('primary or official');
  });

  it('requires documented non-blank search notes for unsupported claims', () => {
    const missingNote = baseClaim({ result: 'unsupported', sources: [] });
    expect(TheoryClaimSchema.safeParse(missingNote).success).toBe(false);
    expect(validateClaimEvidence(missingNote).join(' ')).toContain('note the search');

    const blankNote = baseClaim({ result: 'unsupported', sources: [], searchNoteDe: '   ', searchNoteEn: '   ' });
    expect(TheoryClaimSchema.safeParse(blankNote).success).toBe(false);

    const withNote = baseClaim({
      result: 'unsupported',
      sources: [],
      searchNoteDe: 'Geprüft in National Archives und PubMed; keine Belege gefunden.',
      searchNoteEn: 'Searched National Archives and PubMed; no reliable evidence found.',
    });
    expect(TheoryClaimSchema.safeParse(withNote).success).toBe(true);
    expect(validateClaimEvidence(withNote)).toEqual([]);
  });

  it('forbids dangerLevel on documented_case entries and never crashes or renders missing dangerLevel as harmless', () => {
    const documentedWithDanger = baseTheory({
      entryType: 'documented_case',
      dangerLevel: 'High',
      assessedClaims: [baseClaim(), baseClaim({ id: 'c2', role: 'embellishment', result: 'refuted', sources: [secondarySource({ claimRelation: 'refutes' })] })],
    });
    expect(TheoryV2Schema.safeParse(documentedWithDanger).success).toBe(false);
    expect(TheorySchema.safeParse(documentedWithDanger).success).toBe(false);
    expect(validateTheoryAssessment(documentedWithDanger).join(' ')).toContain('must not carry a dangerLevel');

    // Import schema enforces 2..6 claim count and evidence rules
    const singleClaimImport = baseTheory({ assessedClaims: [baseClaim()] });
    expect(TheorySchema.safeParse(singleClaimImport).success).toBe(false);

    const documentedClean = baseTheory({
      id: 't-mkultra',
      entryType: 'documented_case',
      assessedClaims: [
        baseClaim({ id: 'c1' }),
        baseClaim({ id: 'c2', role: 'embellishment', result: 'refuted', sources: [secondarySource({ claimRelation: 'refutes' })] }),
      ],
      documentedHarm: {
        harmedDe: 'Unwissende Versuchspersonen in den USA und Kanada.',
        harmedEn: 'Unwitting human test subjects in the US and Canada.',
        responsibleDe: 'CIA (Technical Services Staff).',
        responsibleEn: 'CIA (Technical Services Staff).',
        outcomeDe: 'Senatsanhörungen 1977 und schärfere Regeln für Einwilligung.',
        outcomeEn: '1977 Senate hearings and stricter informed-consent oversight.',
        sources: [officialSource()],
      },
    });
    expect(TheoryV2Schema.safeParse(documentedClean).success).toBe(true);
    expect(TheorySchema.safeParse(documentedClean).success).toBe(true);
    expect(validateTheoryAssessment(documentedClean)).toEqual([]);

    // Missing dangerLevel never crashes and never evaluates as 'low' (harmless) or severe Threat
    expect(tierOf(documentedClean)).toBeNull();
    expect(tiersOf([documentedClean])).toEqual([]);
    expect(globeEntries([documentedClean])).toEqual([]);
    expect(isSevere(documentedClean)).toBe(false);
    expect(archiveStats([documentedClean]).severe).toBe(0);
    expect(dangerBadgeClass(documentedClean)).toContain('--dd-color-ink-muted');
    expect(dangerBadgeClass(documentedClean)).not.toContain('--dd-tier-low');
  });

  it('checks editorial entryType consistency and bilingual DE/EN claim parity', () => {
    const docCore = baseClaim({ id: 'c1', role: 'core', result: 'documented' });
    const refCore = baseClaim({ id: 'c1', role: 'core', result: 'refuted', sources: [secondarySource({ claimRelation: 'refutes' })] });
    expect(checkEntryTypeConsistency('without_evidence', [docCore])).toHaveLength(1);
    expect(checkEntryTypeConsistency('documented_case', [refCore])).toHaveLength(1);
    expect(checkEntryTypeConsistency('documented_case', [])).toHaveLength(1);
    expect(checkEntryTypeConsistency('true_core', [])).toHaveLength(1);
    expect(checkEntryTypeConsistency('true_core', [docCore])).toEqual([]);

    const deEntry = baseTheory({ id: 't15', entryType: 'true_core', assessedClaims: [docCore] });
    const enMatch = baseTheory({ id: 't15', entryType: 'true_core', assessedClaims: [docCore] });
    const enMismatch = baseTheory({ id: 't15', entryType: 'true_core', assessedClaims: [refCore] });
    const enExtra = baseTheory({ id: 't99', entryType: 'legend' });
    expect(checkBilingualClaimParity([deEntry], [enMatch])).toEqual([]);
    expect(checkBilingualClaimParity([deEntry], [enMismatch])).toHaveLength(1);
    expect(checkBilingualClaimParity([deEntry], [enMatch, enExtra]).join(' ')).toContain('missing German counterpart');
    expect(checkBilingualClaimParity([deEntry], []).join(' ')).toContain('missing English counterpart');
  });

  it('preserves v2.3.x legacy exports and stored user theories without data loss', () => {
    const legacyV23Export = {
      schemaVersion: '1',
      en: [
        {
          id: 'user-legacy-23',
          title: 'Legacy Entry from v2.3.1',
          shortDescription: 'Saved before Step 6 existed.',
          category: 'Historical',
          dangerLevel: 'Low',
          popularity: 42,
          originYear: '1999',
          tags: ['Archive'],
          relatedIds: ['t16'],
          isUserCreated: true,
          lastEdited: 1730000000000,
        },
      ],
    };
    const parsedImport = TheoryImportSchema.safeParse(legacyV23Export);
    expect(parsedImport.success).toBe(true);
    if (parsedImport.success) {
      expect(parsedImport.data.en?.[0].popularity).toBe(42);
      expect(parsedImport.data.en?.[0].relatedIds).toEqual(['t16']);
      expect(parsedImport.data.en?.[0].assessedClaims).toBeUndefined();
    }
    expect(TheoryV2Schema.safeParse(legacyV23Export.en[0]).success).toBe(true);
  });
});
