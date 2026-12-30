import { describe, expect, it } from 'vitest';
import { assessedClaimsOf, documentedHarmOf } from '@/data/assessments';
import { THEORIES_DE, THEORIES_EN } from '@/data/index';
import { CATALOG_REFERENCES } from '@/data/references';
import type { Theory, TheoryClaim, TheorySource } from '@/types';
import { buildClaimNarrationSections, sanitizeForSpeech } from '@/utils/claimNarration';

const SAMPLE_REFUTING_SOURCE: TheorySource = {
  url: 'https://example.org/contradicting-study',
  titleDe: 'Unabhängige Gegenprüfung',
  titleEn: 'Independent Counter-Check',
  publisher: 'Verification Institute',
  publishedYear: 2025,
  kind: 'scholarly',
  claimRelation: 'refutes',
  claimScopeDe: 'Quelle zwei widerspricht der Kernaussage direkt.',
  claimScopeEn: 'Source two directly contradicts the core claim.',
  noteDe: 'Prüft die angeführten Belege und findet keinen Zusammenhang mit der behaupteten Ursache.',
  noteEn: 'Examines the cited evidence and finds no connection with the claimed cause.',
  limitationsDe: 'Begrenzt auf öffentlich zugängliche Datensätze.',
  limitationsEn: 'Limited to publicly accessible datasets.',
  verificationStatus: 'VERIFIED',
  checkedOn: '2026-12-30',
};

describe('buildClaimNarrationSections (#619)', () => {
  it('maps owner-approved worked examples (t79 MKUltra, t15 Remote Viewing, t16 JFK) into attributed, URL-free sections in EN and DE', () => {
    for (const id of ['t79', 't15', 't16', 't2'] as const) {
      for (const language of ['en', 'de'] as const) {
        const list = language === 'de' ? THEORIES_DE : THEORIES_EN;
        const theory = list.find((entry) => entry.id === id)!;
        const snapshot = structuredClone(theory);

        const sections = buildClaimNarrationSections({
          theory,
          language,
          references: CATALOG_REFERENCES[id],
          assessedClaims: assessedClaimsOf(theory),
          documentedHarm: documentedHarmOf(theory),
          includeFullReferences: true,
        });

        expect(sections.length).toBeGreaterThanOrEqual(5);
        expect(sections[0].kind).toBe('overview');
        expect(sections.every((section) => !/https?:\/\//i.test(section.spokenText))).toBe(true);
        expect(sections.some((section) => section.kind === 'sources')).toBe(true);
        // Never mutates catalog data
        expect(theory).toEqual(snapshot);
      }
    }
  });

  it('preserves negations, quoted claims, and contradicting sources verbatim in German and English', () => {
    const theory: Theory = {
      id: 'fixture-negation',
      title: 'Negation Fixture',
      shortDescription: '„Die Behauptung ist nicht belegt. Quelle zwei widerspricht ihr.“',
      category: 'Test',
      entryType: 'open_question',
      tags: ['test'],
    };
    const claim: TheoryClaim = {
      id: 'fix-c1',
      textDe: '„Die Behauptung ist nicht belegt.“ Ein Sprecher sagte, man habe „keine Beweise gefunden“.',
      textEn: '“The claim is not substantiated.” A spokesperson stated they had “not found any evidence.”',
      role: 'core',
      result: 'disputed',
      sources: [SAMPLE_REFUTING_SOURCE],
      reasonDe: 'Quelle zwei widerspricht ihr ausdrücklich.',
      reasonEn: 'Source two explicitly contradicts it.',
      wouldChangeDe: 'Neue überprüfbare Primärakten.',
      wouldChangeEn: 'New verifiable primary records.',
    };

    const deSections = buildClaimNarrationSections({
      theory,
      language: 'de',
      references: [SAMPLE_REFUTING_SOURCE],
      assessedClaims: [claim],
    });
    const enSections = buildClaimNarrationSections({
      theory,
      language: 'en',
      references: [SAMPLE_REFUTING_SOURCE],
      assessedClaims: [claim],
    });

    const deClaim = deSections.find((s) => s.kind === 'claim')!;
    const deContra = deSections.find((s) => s.kind === 'contradicting')!;
    expect(deClaim.spokenText).toContain('nicht belegt');
    expect(deClaim.spokenText).toContain('keine Beweise gefunden');
    expect(deContra.spokenText).toContain('Quelle zwei widerspricht');
    expect(deContra.targetId).toBe('claim-fix-c1');

    const enClaim = enSections.find((s) => s.kind === 'claim')!;
    const enContra = enSections.find((s) => s.kind === 'contradicting')!;
    expect(enClaim.spokenText).toContain('not substantiated');
    expect(enClaim.spokenText).toContain('not found any evidence');
    expect(enContra.spokenText).toContain('Source two directly contradicts');
  });

  it('never infers a classification or harmless rating when entryType is missing or a claim is pending', () => {
    const unrated: Theory = {
      id: 'fixture-unrated',
      title: 'Unrated Topic',
      shortDescription: 'Summary without classification.',
      category: 'Test',
      tags: [],
    };
    const pendingClaim: TheoryClaim = {
      id: 'u-c1',
      textDe: 'Eine noch nicht geprüfte Aussage.',
      textEn: 'A statement not yet reviewed.',
      role: 'core',
      result: 'pending',
      sources: [],
      reasonDe: 'Prüfung steht noch aus.',
      reasonEn: 'Review is still pending.',
      wouldChangeDe: 'Direkt gelesene Primärquellen.',
      wouldChangeEn: 'Directly read primary sources.',
    };

    const noClaimsEn = buildClaimNarrationSections({ theory: unrated, language: 'en', references: [] });
    expect(noClaimsEn[0].spokenText).toContain('No editorial classification is available yet');
    expect(noClaimsEn[1].kind).toBe('evidence_profile');
    expect(noClaimsEn[1].spokenText).toContain('establishes neither truth nor falsehood');

    const withPendingDe = buildClaimNarrationSections({
      theory: unrated,
      language: 'de',
      references: [],
      assessedClaims: [pendingClaim],
    });
    const assessment = withPendingDe.find((s) => s.kind === 'assessment')!;
    expect(assessment.spokenText).toContain('Offen. Noch nicht bewertet');
    expect(assessment.spokenText).toContain('weder als widerlegt noch als harmlos');
  });

  it('separates documented harm from threat ratings on MKUltra (t79) and keeps core vs disputed additions distinct', () => {
    const mk = THEORIES_EN.find((entry) => entry.id === 't79')!;
    const sections = buildClaimNarrationSections({
      theory: mk,
      language: 'en',
      references: CATALOG_REFERENCES.t79,
      assessedClaims: assessedClaimsOf(mk),
      documentedHarm: documentedHarmOf(mk),
    });

    const harm = sections.find((s) => s.kind === 'documented_harm')!;
    expect(harm.targetId).toBe('documented-harm');
    expect(harm.spokenText).toContain('separate from conspiracy threat ratings');

    const coreAssessment = sections.find((s) => s.id === 't79-c1-assessment')!;
    const disputedAssessment = sections.find((s) => s.id === 't79-c3-assessment')!;
    expect(coreAssessment.spokenText).toContain('Documented.');
    expect(disputedAssessment.spokenText).toContain('Disputed.');
  });

  it('includes contextual and narrative-documenting references on unassessed entries without requiring full references', () => {
    const unassessed: Theory = {
      id: 'fixture-context',
      title: 'Contextual Topic',
      shortDescription: 'Historical legend with contextual sources only.',
      category: 'Test',
      tags: [],
    };
    const contextSource: TheorySource = {
      url: 'https://example.org/history-overview',
      titleDe: 'Historischer Überblick',
      titleEn: 'Historical Overview',
      publisher: 'Archive Press',
      publishedYear: 2024,
      kind: 'reference',
      claimRelation: 'documents_narrative',
      verificationStatus: 'VERIFIED',
      checkedOn: '2026-12-30',
    };

    const sections = buildClaimNarrationSections({
      theory: unassessed,
      language: 'en',
      references: [contextSource],
    });
    const contextSection = sections.find((s) => s.id === 'fixture-context-context-sources');
    expect(contextSection).toBeDefined();
    expect(contextSection?.spokenText).toContain('Historical Overview');
    expect(contextSection?.targetId).toBe('curated-references');
  });

  it('strips raw URLs while preserving surrounding punctuation', () => {
    expect(sanitizeForSpeech('See https://example.com/a?x=1 for details.')).toBe('See for details.');
    expect(sanitizeForSpeech('See www.example.com/path for details.')).toBe('See for details.');
    expect(sanitizeForSpeech('See https://example.org. It is not proven.')).toBe('See. It is not proven.');
    expect(sanitizeForSpeech('Details (https://example.org/doc) stay clear.')).toBe('Details stay clear.');
    expect(sanitizeForSpeech('Archive (see https://example.org/doc) stays clear.')).toBe('Archive (see) stays clear.');
  });
});
