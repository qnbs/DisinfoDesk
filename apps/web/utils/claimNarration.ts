import type {
  ClaimResult,
  ClaimRole,
  DocumentedHarm,
  Language,
  Theory,
  TheoryClaim,
  TheoryEntryType,
  TheorySource,
} from '../types';
import { DEFAULT_CLAIM_RELATION } from './claimAssessment';
import { evaluateClaimEvidence, evaluateTheoryEvidence, type EvidencePosture } from './evidenceRubric';

export type NarrationSectionKind =
  | 'overview'
  | 'documented_harm'
  | 'claim'
  | 'assessment'
  | 'supporting'
  | 'contradicting'
  | 'unknowns'
  | 'evidence_profile'
  | 'sources';

export interface NarrationSection {
  readonly id: string;
  readonly kind: NarrationSectionKind;
  readonly label: string;
  readonly spokenText: string;
  /** DOM element ID to jump back to when the listener requests the matching visible evidence. */
  readonly targetId: string;
  readonly claimId?: string;
}

export interface ClaimNarrationInput {
  readonly theory: Theory;
  readonly language: Language;
  readonly references: readonly TheorySource[];
  readonly assessedClaims?: readonly TheoryClaim[];
  readonly documentedHarm?: DocumentedHarm;
  readonly includeFullReferences?: boolean;
}

interface NarrationStrings {
  readonly overviewLabel: string;
  readonly entryPrefix: string;
  readonly unratedNote: string;
  readonly documentedHarmLabel: string;
  readonly documentedHarmPrefix: string;
  readonly harmedPrefix: string;
  readonly responsiblePrefix: string;
  readonly outcomePrefix: string;
  readonly claimLabel: (index: number, role: ClaimRole) => string;
  readonly attributedClaimPrefix: (role: ClaimRole) => string;
  readonly assessmentLabel: (index: number) => string;
  readonly assessmentPrefix: string;
  readonly supportingLabel: (index?: number) => string;
  readonly contradictingLabel: (index?: number) => string;
  readonly unknownsLabel: (index?: number) => string;
  readonly searchNotePrefix: string;
  readonly wouldChangePrefix: string;
  readonly contextSourcesPrefix: string;
  readonly contestedCaveat: string;
  readonly evidenceProfileLabel: string;
  readonly absenceRule: string;
  readonly sourceLabel: (index: number) => string;
  readonly referencePrefix: (index: number) => string;
  readonly scopePrefix: string;
  readonly limitationsPrefix: string;
  readonly entryTypes: Readonly<Record<TheoryEntryType, string>>;
  readonly claimResults: Readonly<Record<ClaimResult, string>>;
  readonly postures: Readonly<Record<EvidencePosture, string>>;
  readonly sourceKinds: Readonly<Record<NonNullable<TheorySource['kind']>, string>>;
  readonly claimRelations: Readonly<Record<NonNullable<TheorySource['claimRelation']>, string>>;
}

interface NarrationContext {
  readonly language: Language;
  readonly strings: NarrationStrings;
}

const STRINGS: Readonly<Record<Language, NarrationStrings>> = {
  en: {
    overviewLabel: 'Overview',
    entryPrefix: 'Entry:',
    unratedNote: 'No editorial classification is available yet. The absence of curated sources proves neither truth nor falsehood.',
    documentedHarmLabel: 'Documented harm',
    documentedHarmPrefix: 'Documented harm and accountability, separate from conspiracy threat ratings.',
    harmedPrefix: 'Who was harmed:',
    responsiblePrefix: 'Who was responsible:',
    outcomePrefix: 'What followed:',
    claimLabel: (index, role) => `${role === 'core' ? 'Core claim' : 'Further claim'} ${index}`,
    attributedClaimPrefix: (role) => (role === 'core' ? 'Attributed core claim:' : 'Attributed further claim:'),
    assessmentLabel: (index) => `Assessment ${index}`,
    assessmentPrefix: 'Assessment:',
    supportingLabel: (index) => (index ? `Supporting sources (${index})` : 'Supporting sources'),
    contradictingLabel: (index) => (index ? `Contradicting sources (${index})` : 'Contradicting sources'),
    unknownsLabel: (index) => (index ? `Unknowns and limits (${index})` : 'Unknowns and limits'),
    searchNotePrefix: 'Search record:',
    wouldChangePrefix: 'What would change this assessment:',
    contextSourcesPrefix: 'Additional context sources:',
    contestedCaveat: 'Marked as contested.',
    evidenceProfileLabel: 'Evidence profile',
    absenceRule: 'The absence of curated references establishes neither truth nor falsehood.',
    sourceLabel: (index) => `Source ${index}`,
    referencePrefix: (index) => `Source ${index}:`,
    scopePrefix: 'Scope:',
    limitationsPrefix: 'Limitations:',
    entryTypes: {
      documented_case: 'Classification: Documented case.',
      true_core: 'Classification: Documented core, disputed extensions.',
      open_question: 'Classification: Open question.',
      without_evidence: 'Classification: Without evidence.',
      belief_and_worldview: 'Classification: Belief and worldview.',
      legend: 'Classification: Legend or folklore.',
    },
    claimResults: {
      documented: 'Documented.',
      disputed: 'Disputed.',
      unsupported: 'Unsupported. Searched, no reliable evidence found; not rated as refuted.',
      refuted: 'Refuted.',
      untestable: 'Untestable.',
      pending: 'Pending. Not yet assessed; never read as refuted or harmless.',
    },
    postures: {
      NO_CURATED_SOURCES: 'No curated sources yet.',
      SINGLE_SUPPORT: 'Single supporting source.',
      SINGLE_REFUTATION: 'Single contradicting source.',
      COMPETING_EVIDENCE: 'Competing findings on the same claim.',
      CONVERGENT_SUPPORT: 'Multiple checked sources support this claim.',
      CONVERGENT_REFUTATION: 'Multiple checked sources contradict this claim.',
      CONTEXT_ONLY: 'Context and narrative record only.',
      SEPARATED_BY_CLAIM: 'Evaluated separately per claim.',
    },
    sourceKinds: {
      primary: 'Primary document',
      official: 'Official source',
      scholarly: 'Scholarly publication',
      journalism: 'Journalism',
      reference: 'Reference work',
    },
    claimRelations: {
      supports: 'supports the claim',
      refutes: 'contradicts the claim',
      contextualizes: 'provides context',
      documents_narrative: 'documents the narrative',
      lead: 'research lead',
    },
  },
  de: {
    overviewLabel: 'Überblick',
    entryPrefix: 'Eintrag:',
    unratedNote: 'Es liegt noch keine redaktionelle Einordnung vor. Das Fehlen kuratierter Quellen belegt weder Wahrheit noch Falschheit.',
    documentedHarmLabel: 'Belegter Schaden',
    documentedHarmPrefix: 'Dokumentierter Schaden und Verantwortung, getrennt von Gefahrenstufen für unbewiesene Erzählungen.',
    harmedPrefix: 'Wer geschädigt wurde:',
    responsiblePrefix: 'Wer verantwortlich war:',
    outcomePrefix: 'Was danach geschah:',
    claimLabel: (index, role) => `${role === 'core' ? 'Kernbehauptung' : 'Zusatzbehauptung'} ${index}`,
    attributedClaimPrefix: (role) => (role === 'core' ? 'Zugeschriebene Kernbehauptung:' : 'Zugeschriebene Zusatzbehauptung:'),
    assessmentLabel: (index) => `Einordnung ${index}`,
    assessmentPrefix: 'Einordnung:',
    supportingLabel: (index) => (index ? `Stützende Quellen (${index})` : 'Stützende Quellen'),
    contradictingLabel: (index) => (index ? `Widersprechende Quellen (${index})` : 'Widersprechende Quellen'),
    unknownsLabel: (index) => (index ? `Offene Fragen & Grenzen (${index})` : 'Offene Fragen & Grenzen'),
    searchNotePrefix: 'Suchnotiz:',
    wouldChangePrefix: 'Was diese Einordnung ändern würde:',
    contextSourcesPrefix: 'Einordnende Quellen:',
    contestedCaveat: 'Als umstritten gekennzeichnet.',
    evidenceProfileLabel: 'Evidenzprofil',
    absenceRule: 'Das Fehlen kuratierter Quellen belegt weder Wahrheit noch Falschheit.',
    sourceLabel: (index) => `Quelle ${index}`,
    referencePrefix: (index) => `Quelle ${index}:`,
    scopePrefix: 'Geltungsbereich:',
    limitationsPrefix: 'Grenzen:',
    entryTypes: {
      documented_case: 'Einstufung: Belegter Fall.',
      true_core: 'Einstufung: Belegter Kern, strittige Zusätze.',
      open_question: 'Einstufung: Offene Frage.',
      without_evidence: 'Einstufung: Ohne Beleg.',
      belief_and_worldview: 'Einstufung: Glaube und Weltbild.',
      legend: 'Einstufung: Legende oder Erzählung.',
    },
    claimResults: {
      documented: 'Belegt.',
      disputed: 'Umstritten.',
      unsupported: 'Unbelegt. Gesucht, kein belastbarer Beleg gefunden; nicht als widerlegt eingestuft.',
      refuted: 'Widerlegt.',
      untestable: 'Nicht prüfbar.',
      pending: 'Offen. Noch nicht bewertet; weder als widerlegt noch als harmlos verstehen.',
    },
    postures: {
      NO_CURATED_SOURCES: 'Noch keine kuratierten Quellen.',
      SINGLE_SUPPORT: 'Einzelbeleg stützt diese Behauptung.',
      SINGLE_REFUTATION: 'Einzelbeleg widerspricht dieser Behauptung.',
      COMPETING_EVIDENCE: 'Konkurrierende Befunde zur selben Behauptung.',
      CONVERGENT_SUPPORT: 'Mehrere geprüfte Quellen stützen diese Behauptung.',
      CONVERGENT_REFUTATION: 'Mehrere geprüfte Quellen widersprechen dieser Behauptung.',
      CONTEXT_ONLY: 'Kontext- und Narrativdokumentation.',
      SEPARATED_BY_CLAIM: 'Nach einzelner Behauptung getrennt bewertet.',
    },
    sourceKinds: {
      primary: 'Primärdokument',
      official: 'Amtliche Quelle',
      scholarly: 'Fachpublikation',
      journalism: 'Journalismus',
      reference: 'Nachschlagewerk',
    },
    claimRelations: {
      supports: 'stützt die Behauptung',
      refutes: 'widerspricht der Behauptung',
      contextualizes: 'ordnet den Kontext ein',
      documents_narrative: 'dokumentiert die Erzählung',
      lead: 'Recherchespur',
    },
  },
};

/** Removes raw URLs and normalizes whitespace while keeping trailing prose punctuation and negations intact. */
export function sanitizeForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/[^\s)]+?(?=[.,;:!?)]*(?:\s|$))/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:!?)])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function pick(language: Language, de?: string, en?: string): string {
  return sanitizeForSpeech(language === 'de' ? (de ?? en ?? '') : (en ?? de ?? ''));
}

function joinParts(parts: readonly (string | undefined | null | false)[]): string {
  return parts
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .map((part) => sanitizeForSpeech(part))
    .join(' ');
}

function describeSourceBrief(source: TheorySource, ctx: NarrationContext): string {
  const title = pick(ctx.language, source.titleDe, source.titleEn);
  const meta = [source.publisher, source.publishedYear ? String(source.publishedYear) : ''].filter(Boolean).join(', ');
  const kind = source.kind ? ctx.strings.sourceKinds[source.kind] : '';
  const scope = pick(ctx.language, source.claimScopeDe, source.claimScopeEn);
  const contested = source.verificationStatus === 'CONTESTED' ? ctx.strings.contestedCaveat : '';
  const header = [title, meta, kind].filter(Boolean).join(' — ');
  return joinParts([`${header}.`, contested, scope]);
}

function buildOverviewSection(theory: Theory, ctx: NarrationContext): NarrationSection {
  const classification = theory.entryType ? ctx.strings.entryTypes[theory.entryType] : ctx.strings.unratedNote;
  return {
    id: `${theory.id}-overview`,
    kind: 'overview',
    label: ctx.strings.overviewLabel,
    spokenText: joinParts([
      `${ctx.strings.entryPrefix} ${theory.title}.`,
      classification,
      theory.shortDescription,
    ]),
    targetId: 'entry-summary',
  };
}

function buildHarmSection(theoryId: string, harm: DocumentedHarm, ctx: NarrationContext): NarrationSection {
  return {
    id: `${theoryId}-harm`,
    kind: 'documented_harm',
    label: ctx.strings.documentedHarmLabel,
    spokenText: joinParts([
      ctx.strings.documentedHarmPrefix,
      `${ctx.strings.harmedPrefix} ${pick(ctx.language, harm.harmedDe, harm.harmedEn)}`,
      `${ctx.strings.responsiblePrefix} ${pick(ctx.language, harm.responsibleDe, harm.responsibleEn)}`,
      `${ctx.strings.outcomePrefix} ${pick(ctx.language, harm.outcomeDe, harm.outcomeEn)}`,
    ]),
    targetId: 'documented-harm',
  };
}

interface PartitionedSources {
  readonly supporting: readonly TheorySource[];
  readonly contradicting: readonly TheorySource[];
  readonly context: readonly TheorySource[];
}

function partitionSources(sources: readonly TheorySource[]): PartitionedSources {
  const supporting: TheorySource[] = [];
  const contradicting: TheorySource[] = [];
  const context: TheorySource[] = [];
  for (const source of sources) {
    const relation = source.claimRelation ?? DEFAULT_CLAIM_RELATION;
    if (relation === 'supports') supporting.push(source);
    else if (relation === 'refutes') contradicting.push(source);
    else context.push(source);
  }
  return { supporting, contradicting, context };
}

function buildDirectionSection(params: {
  readonly id: string;
  readonly kind: 'supporting' | 'contradicting';
  readonly label: string;
  readonly sources: readonly TheorySource[];
  readonly targetId: string;
  readonly claimId?: string;
  readonly ctx: NarrationContext;
}): NarrationSection | null {
  if (params.sources.length === 0) return null;
  return {
    id: params.id,
    kind: params.kind,
    label: params.label,
    spokenText: joinParts([
      `${params.label}:`,
      ...params.sources.map((source) => describeSourceBrief(source, params.ctx)),
    ]),
    targetId: params.targetId,
    claimId: params.claimId,
  };
}

function buildUnknownsSection(
  claim: TheoryClaim,
  index: number,
  contextSources: readonly TheorySource[],
  ctx: NarrationContext,
): NarrationSection | null {
  const searchNote = pick(ctx.language, claim.searchNoteDe, claim.searchNoteEn);
  const wouldChange = pick(ctx.language, claim.wouldChangeDe, claim.wouldChangeEn);
  const contextLine = contextSources.length > 0
    ? `${ctx.strings.contextSourcesPrefix} ${contextSources.map((s) => describeSourceBrief(s, ctx)).join(' ')}`
    : '';
  const body = joinParts([
    searchNote && `${ctx.strings.searchNotePrefix} ${searchNote}`,
    contextLine,
    wouldChange && `${ctx.strings.wouldChangePrefix} ${wouldChange}`,
  ]);
  if (!body) return null;
  const label = ctx.strings.unknownsLabel(index);
  return {
    id: `${claim.id}-unknowns`,
    kind: 'unknowns',
    label,
    spokenText: joinParts([`${label}:`, body]),
    targetId: `claim-${claim.id}`,
    claimId: claim.id,
  };
}

function buildSingleClaimSections(claim: TheoryClaim, index: number, ctx: NarrationContext): NarrationSection[] {
  const targetId = `claim-${claim.id}`;
  const { profile } = evaluateClaimEvidence(claim);
  const groups = partitionSources(claim.sources);

  const candidates: Array<NarrationSection | null> = [
    {
      id: `${claim.id}-claim`,
      kind: 'claim',
      label: ctx.strings.claimLabel(index, claim.role),
      spokenText: joinParts([ctx.strings.attributedClaimPrefix(claim.role), pick(ctx.language, claim.textDe, claim.textEn)]),
      targetId,
      claimId: claim.id,
    },
    {
      id: `${claim.id}-assessment`,
      kind: 'assessment',
      label: ctx.strings.assessmentLabel(index),
      spokenText: joinParts([
        ctx.strings.assessmentPrefix,
        ctx.strings.claimResults[claim.result],
        ctx.strings.postures[profile.posture],
        pick(ctx.language, claim.reasonDe, claim.reasonEn),
      ]),
      targetId,
      claimId: claim.id,
    },
    buildDirectionSection({
      id: `${claim.id}-supporting`,
      kind: 'supporting',
      label: ctx.strings.supportingLabel(index),
      sources: groups.supporting,
      targetId,
      claimId: claim.id,
      ctx,
    }),
    buildDirectionSection({
      id: `${claim.id}-contradicting`,
      kind: 'contradicting',
      label: ctx.strings.contradictingLabel(index),
      sources: groups.contradicting,
      targetId,
      claimId: claim.id,
      ctx,
    }),
    buildUnknownsSection(claim, index, groups.context, ctx),
  ];

  return candidates.filter((section): section is NarrationSection => section !== null);
}

function buildUnassessedEvidenceSections(
  theoryId: string,
  references: readonly TheorySource[],
  ctx: NarrationContext,
): NarrationSection[] {
  const profile = evaluateTheoryEvidence(references);
  const groups = partitionSources(references);
  const candidates: Array<NarrationSection | null> = [
    {
      id: `${theoryId}-evidence-profile`,
      kind: 'evidence_profile',
      label: ctx.strings.evidenceProfileLabel,
      spokenText: joinParts([
        `${ctx.strings.evidenceProfileLabel}:`,
        ctx.strings.postures[profile.posture],
        ctx.strings.absenceRule,
      ]),
      targetId: 'evidence-rubric',
    },
    buildDirectionSection({
      id: `${theoryId}-supporting`,
      kind: 'supporting',
      label: ctx.strings.supportingLabel(),
      sources: groups.supporting,
      targetId: 'curated-references',
      ctx,
    }),
    buildDirectionSection({
      id: `${theoryId}-contradicting`,
      kind: 'contradicting',
      label: ctx.strings.contradictingLabel(),
      sources: groups.contradicting,
      targetId: 'curated-references',
      ctx,
    }),
    groups.context.length > 0
      ? {
          id: `${theoryId}-context-sources`,
          kind: 'sources',
          label: ctx.strings.contextSourcesPrefix.replace(/:$/, ''),
          spokenText: joinParts([
            ctx.strings.contextSourcesPrefix,
            ...groups.context.map((source) => describeSourceBrief(source, ctx)),
          ]),
          targetId: 'curated-references',
        }
      : null,
  ];

  return candidates.filter((section): section is NarrationSection => section !== null);
}

function buildReferenceSection(
  theoryId: string,
  source: TheorySource,
  number: number,
  ctx: NarrationContext,
): NarrationSection {
  const title = pick(ctx.language, source.titleDe, source.titleEn);
  const meta = [source.authors, source.publisher, source.publishedYear ? String(source.publishedYear) : ''].filter(Boolean).join(', ');
  const kind = source.kind ? ctx.strings.sourceKinds[source.kind] : '';
  const relation = source.claimRelation ? ctx.strings.claimRelations[source.claimRelation] : '';
  const scope = pick(ctx.language, source.claimScopeDe, source.claimScopeEn);
  const note = pick(ctx.language, source.noteDe, source.noteEn);
  const limitations = pick(ctx.language, source.limitationsDe, source.limitationsEn);
  const contested = source.verificationStatus === 'CONTESTED' ? ctx.strings.contestedCaveat : '';

  return {
    id: `${theoryId}-ref-${number}`,
    kind: 'sources',
    label: ctx.strings.sourceLabel(number),
    spokenText: joinParts([
      ctx.strings.referencePrefix(number),
      `${[title, meta, kind].filter(Boolean).join(' — ')}.`,
      relation && `${relation}.`,
      contested,
      scope && `${ctx.strings.scopePrefix} ${scope}`,
      note,
      limitations && `${ctx.strings.limitationsPrefix} ${limitations}`,
    ]),
    targetId: `ref-${number}`,
  };
}

/**
 * Maps an archive entry's structured data into labeled, spoken sections for local narration (#619).
 * Preserves attribution, negations, contradicting sources, and unrated/unknown disclaimers without raw URLs.
 */
export function buildClaimNarrationSections({
  theory,
  language,
  references,
  assessedClaims,
  documentedHarm,
  includeFullReferences = false,
}: ClaimNarrationInput): NarrationSection[] {
  const ctx: NarrationContext = { language, strings: STRINGS[language] };
  const sections: NarrationSection[] = [buildOverviewSection(theory, ctx)];

  if (documentedHarm) {
    sections.push(buildHarmSection(theory.id, documentedHarm, ctx));
  }

  if (assessedClaims && assessedClaims.length > 0) {
    assessedClaims.forEach((claim, index) => {
      sections.push(...buildSingleClaimSections(claim, index + 1, ctx));
    });
  } else {
    sections.push(...buildUnassessedEvidenceSections(theory.id, references, ctx));
  }

  if (includeFullReferences && references.length > 0) {
    references.forEach((source, index) => {
      sections.push(buildReferenceSection(theory.id, source, index + 1, ctx));
    });
  }

  return sections;
}
