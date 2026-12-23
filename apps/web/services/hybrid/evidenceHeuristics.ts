import type { EvidenceTier, Language, SourceItem, Theory, TheoryDetail, TheorySource } from '../../types';
import { CATALOG_REFERENCES } from '../../data/references';
import { translate } from '../../i18n/translate';
import { pickLocalized } from '../../utils/localizedContent';
import { heuristicRegistry, type HeuristicRegistry } from './heuristicRegistry';
import { getCachedRetrievalIndex, type CorpusSnapshot, type RetrievalHit } from './localRetrieval';
import { EVIDENCE_RULE_VERSIONS } from './types';

/**
 * Evidence-first deterministic offline claim assessment (#435, #152, #444).
 *
 * Non-negotiable scientific-integrity invariants:
 * - Sentiment/tone/punctuation/identity NEVER influence extracted claims, evidence tier, or scores.
 * - Zero fabricated URLs, studies, or citations: every non-notice source originates verbatim
 *   from bundled `CATALOG_REFERENCES` or `theory.references`.
 * - Strict record-identity binding (`recordId` + `recordRevision`) preventing stale cross-record results (#380).
 * - Explicit `INSUFFICIENT` abstention whenever curated local evidence is absent.
 */

export const MAX_ASSESSMENT_INPUT_CHARS = 12_000;

export interface StructuralClaimSignals {
  extractedClaims: string[];
  years: string[];
  quantities: string[];
  explicitCitations: string[];
}

export interface OfflineAssessmentInput {
  theory: Theory;
  language: Language;
  snapshot?: CorpusSnapshot;
  includeRelatedRetrieval?: boolean;
}

export interface OfflineClaimAssessment {
  recordId: string;
  recordRevision: number;
  signals: StructuralClaimSignals;
  hasCuratedEvidence: boolean;
  evidenceTier: EvidenceTier;
  directReferenceCount: number;
  matchedSources: SourceItem[];
  relatedHits: RetrievalHit[];
  verificationChecklist: string[];
  sourceIds: string[];
  limitations: string[];
  abstained: boolean;
}

const YEAR_REGEX = /\b(1[6-9]\d{2}|20\d{2})\b/g;
const QUANTITY_REGEX =
  /\b\d+(?:[.,]\d+)?\s*(?:%|(?:km|m|mio\.?|million(?:en)?|milliarden|billion|tons|megatons|jahre|years|euro|eur|usd)\b)/gi;
const CITATION_REGEX = /(?:https?:\/\/[^\s)>"']+|10\.\d{4,9}\/[^\s)>"']+)/gi;

function normalizeSentenceForExtraction(raw: string): string {
  // Strip repeated exclamation/question emphasis and collapse horizontal whitespace while preserving newlines.
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[!?]+/g, '.')
    .replace(/\.{2,}/g, '.')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim()
    .replace(/\.+$/g, '');
}

function uniqueSorted(values: readonly string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

function stripTrailingCitationPunctuation(raw: string): string {
  return raw.replace(/[.,!?;:]+$/g, '');
}

/** Extract structural, sentiment-blind claim sentences, dates, quantities, and explicit citations. */
export function extractStructuralSignals(input: { text: string; maxClaims?: number }): StructuralClaimSignals {
  const bounded = input.text.slice(0, MAX_ASSESSMENT_INPUT_CHARS);
  const maxClaims = input.maxClaims ?? 6;
  const cleaned = normalizeSentenceForExtraction(bounded);

  const rawSentences = cleaned
    .split(/(?:\.\s+|\n+)/)
    .map((segment) => segment.trim().replace(/\.+$/g, '').trim())
    .filter((segment) => segment.length >= 12);

  // Deduplicate case-insensitively so ALL-CAPS emphasis produces identical claim sets.
  const seenLower = new Set<string>();
  const extractedClaims: string[] = [];
  for (const sentence of rawSentences) {
    const key = sentence.toLowerCase();
    if (seenLower.has(key)) continue;
    seenLower.add(key);
    extractedClaims.push(sentence);
    if (extractedClaims.length >= maxClaims) break;
  }

  const years = uniqueSorted(bounded.match(YEAR_REGEX) ?? []);
  const quantities = uniqueSorted((bounded.match(QUANTITY_REGEX) ?? []).map((q) => q.trim().toLowerCase()));
  const explicitCitations = uniqueSorted(
    (bounded.match(CITATION_REGEX) ?? []).map(stripTrailingCitationPunctuation).filter(Boolean),
  );

  return { extractedClaims, years, quantities, explicitCitations };
}

function theorySourceToItem(params: { ref: TheorySource; language: Language }): SourceItem {
  const { ref, language } = params;
  const title = pickLocalized(language, ref.titleDe, ref.titleEn);
  const note = pickLocalized(language, ref.noteDe, ref.noteEn);
  const meta = [ref.publisher, ref.publishedYear, ref.verificationStatus].filter(Boolean).join(' · ');
  return {
    title: meta ? `${title} (${meta})` : title,
    url: ref.url,
    snippet: note || undefined,
    sourceType: 'WEB',
    provenance: 'CURATED',
  };
}

export function buildEvidenceChecklist(params: {
  signals: StructuralClaimSignals;
  hasCuratedEvidence: boolean;
  language: Language;
}): string[] {
  const { signals, hasCuratedEvidence, language } = params;
  const items: string[] = [];
  if (!hasCuratedEvidence) {
    items.push(translate('services.hybrid.checkPrimarySource', {}, language));
  }
  if (signals.years.length > 0) {
    items.push(translate('services.hybrid.checkVerifyDates', { years: signals.years.join(', ') }, language));
  }
  if (signals.quantities.length > 0) {
    items.push(
      translate('services.hybrid.checkVerifyQuantities', { quantities: signals.quantities.join(', ') }, language),
    );
  }
  if (signals.explicitCitations.length > 0) {
    items.push(translate('services.hybrid.checkInspectUrls', {}, language));
  }
  items.push(translate('services.hybrid.checkSeparateFact', {}, language));
  return items;
}

function collectRelatedCuratedHits(input: OfflineAssessmentInput): RetrievalHit[] {
  if (!input.includeRelatedRetrieval || !input.snapshot) return [];
  const index = getCachedRetrievalIndex(input.snapshot);
  const query = `${input.theory.title} ${input.theory.tags.slice(0, 4).join(' ')}`.trim();
  const result = index.search(query, { entityTypes: ['reference'], limit: 4, includeExcerpts: true });
  return result.hits.filter((hit) => hit.entityId !== input.theory.id);
}

/** Only references directly linked to this record upgrade offline evidence above INSUFFICIENT. */
function deriveOfflineEvidenceTier(directRefCount: number): EvidenceTier {
  return directRefCount > 0 ? 'LIMITED' : 'INSUFFICIENT';
}

/** Run evidence-first offline claim assessment strictly bound to the supplied record ID/revision (#435). */
export function assessTheoryOffline(input: OfflineAssessmentInput): OfflineClaimAssessment {
  const { theory, language } = input;
  const combinedText = [
    theory.title,
    theory.shortDescription,
    pickLocalized(language, theory.factCheckNoteDe, theory.factCheckNoteEn),
  ]
    .filter(Boolean)
    .join('. ');

  const signals = extractStructuralSignals({ text: combinedText });
  const directSources = directReferences(theory).map((ref) => theorySourceToItem({ ref, language }));
  const relatedHits = collectRelatedCuratedHits(input);

  const hasCuratedEvidence = directSources.length > 0;
  const evidenceTier = deriveOfflineEvidenceTier(directSources.length);

  const verificationChecklist = buildEvidenceChecklist({ signals, hasCuratedEvidence, language });
  const sourceIds = uniqueSorted([
    ...(directSources.length > 0 ? [theory.id] : []),
    ...relatedHits.map((hit) => hit.entityId),
  ]);
  const disclosure = translate('services.hybrid.disclosureNotice', {}, language);
  const missingNote = translate('services.hybrid.evidenceMissingSummary', {}, language);

  return {
    recordId: theory.id,
    recordRevision: theory.lastEdited ?? 0,
    signals,
    hasCuratedEvidence,
    evidenceTier,
    directReferenceCount: directSources.length,
    matchedSources: directSources,
    relatedHits,
    verificationChecklist,
    sourceIds,
    limitations: hasCuratedEvidence ? [disclosure] : [disclosure, missingNote],
    abstained: !hasCuratedEvidence && signals.extractedClaims.length === 0,
  };
}

function assertAssessmentMatchesTheory(theory: Theory, assessment: OfflineClaimAssessment): void {
  const expectedRevision = theory.lastEdited ?? 0;
  if (assessment.recordId !== theory.id || assessment.recordRevision !== expectedRevision) {
    throw new Error(
      `STALE_ASSESSMENT_MISMATCH: assessment (${assessment.recordId}@${assessment.recordRevision}) does not match theory (${theory.id}@${expectedRevision}).`,
    );
  }
}

const directReferences = (theory: Theory): readonly TheorySource[] => theory.references ?? CATALOG_REFERENCES[theory.id] ?? [];

/** Names the sources that the archive has classified this way. Rules do not judge themselves whether a source supports a claim. */
function classifiedSources(theory: Theory, relation: 'supports' | 'refutes', language: Language): string | null {
  const titles = directReferences(theory)
    .filter(({ claimRelation }) => claimRelation === relation)
    .map(({ titleDe, titleEn }) => pickLocalized(language, titleDe, titleEn));
  return titles.length > 0 ? `${translate(`services.hybrid.classified.${relation}`, {}, language)} ${titles.join('; ')}` : null;
}

function formatSupportingSummary(theory: Theory, hasSources: boolean, language: Language): string {
  return classifiedSources(theory, 'supports', language)
    ?? translate(hasSources ? 'services.hybrid.classified.noSupport' : 'services.hybrid.evidenceMissingSummary', {}, language);
}

function formatCounterEvidenceSummary(theory: Theory, language: Language): string {
  const counterArgs = language === 'de' ? theory.counterArgumentsDe : theory.counterArgumentsEn;
  const parts = [
    classifiedSources(theory, 'refutes', language),
    counterArgs?.length ? `${translate('services.hybrid.counterEvidenceNote', {}, language)} ${counterArgs.join(' ')}` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join('\n\n') : translate('services.hybrid.noCounterEvidenceNote', {}, language);
}

/** Convert an `OfflineClaimAssessment` into a `TheoryDetail` preserving honest curated/notice provenance. */
export function offlineAssessmentToTheoryDetail(params: {
  theory: Theory;
  assessment: OfflineClaimAssessment;
  language: Language;
}): TheoryDetail {
  const { theory, assessment, language } = params;
  assertAssessmentMatchesTheory(theory, assessment);
  const count = assessment.directReferenceCount;
  const noticeSource: SourceItem = {
    title: translate('services.hybrid.disclosureNotice', {}, language),
    sourceType: 'LOCAL',
    provenance: 'NOTICE',
  };

  return {
    ...theory,
    claims: assessment.signals.extractedClaims,
    fullDescription: theory.shortDescription,
    originStory: theory.originYear
      ? translate('services.hybrid.originLocalNote', { year: theory.originYear }, language)
      : translate('services.hybrid.originUnknownNote', {}, language),
    evidenceFor: formatSupportingSummary(theory, assessment.hasCuratedEvidence, language),
    debunking: formatCounterEvidenceSummary(theory, language),
    scientificConsensus: translate('services.hybrid.consensusOfflineNote', {}, language),
    uncertainty: assessment.hasCuratedEvidence
      ? translate('services.hybrid.uncertaintyWithSources', { count }, language)
      : translate('services.hybrid.uncertaintyNoSources', {}, language),
    evidenceTier: assessment.evidenceTier,
    sources: [...assessment.matchedSources, noticeSource],
    lastUpdated: Date.now(),
  };
}

function runTheoryAssessmentTask(params: {
  input: OfflineAssessmentInput;
  includeRelatedRetrieval: boolean;
}) {
  const assessment = assessTheoryOffline({
    ...params.input,
    includeRelatedRetrieval: params.includeRelatedRetrieval,
  });
  return {
    data: assessment.abstained ? null : assessment,
    abstained: assessment.abstained,
    sourceIds: assessment.sourceIds,
    retrievalMode: params.includeRelatedRetrieval ? ('local-lexical' as const) : ('curated-catalog' as const),
    limitations: assessment.limitations,
  };
}

/** Register deterministic `analyzeTheory` basic & advanced handlers on the shared registry (#435). */
export function registerEvidenceHeuristicTasks(registry: HeuristicRegistry = heuristicRegistry): void {
  registry.register<OfflineAssessmentInput, OfflineClaimAssessment>({
    taskId: 'analyzeTheory',
    tier: 'basic',
    ruleVersion: EVIDENCE_RULE_VERSIONS.basic,
    maxInputChars: MAX_ASSESSMENT_INPUT_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.theory.title.length + input.theory.shortDescription.length,
    execute: (input) => runTheoryAssessmentTask({ input, includeRelatedRetrieval: false }),
  });

  registry.register<OfflineAssessmentInput, OfflineClaimAssessment>({
    taskId: 'analyzeTheory',
    tier: 'advanced',
    ruleVersion: EVIDENCE_RULE_VERSIONS.advanced,
    maxInputChars: MAX_ASSESSMENT_INPUT_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.theory.title.length + input.theory.shortDescription.length,
    execute: (input) => runTheoryAssessmentTask({ input, includeRelatedRetrieval: true }),
  });
}

registerEvidenceHeuristicTasks(heuristicRegistry);
