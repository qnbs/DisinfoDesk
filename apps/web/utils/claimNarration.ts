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
  readonly claimRoleLabels: Readonly<Record<ClaimRole, string>>;
  readonly claimRolePrefixes: Readonly<Record<ClaimRole, string>>;
  readonly assessmentBaseLabel: string;
  readonly assessmentPrefix: string;
  readonly supportingBaseLabel: string;
  readonly contradictingBaseLabel: string;
  readonly unknownsBaseLabel: string;
  readonly searchNotePrefix: string;
  readonly wouldChangePrefix: string;
  readonly contextSourcesPrefix: string;
  readonly contestedCaveat: string;
  readonly evidenceProfileLabel: string;
  readonly absenceRule: string;
  readonly sourceBaseLabel: string;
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

interface LocalizedPair {
  readonly de?: string;
  readonly en?: string;
}

interface IndexedClaim {
  readonly claim: TheoryClaim;
  readonly position: number;
}

interface IndexedReference {
  readonly theory: Theory;
  readonly source: TheorySource;
  readonly position: number;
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
    claimRoleLabels: { core: 'Core claim', embellishment: 'Further claim' },
    claimRolePrefixes: { core: 'Attributed core claim:', embellishment: 'Attributed further claim:' },
    assessmentBaseLabel: 'Assessment',
    assessmentPrefix: 'Assessment:',
    supportingBaseLabel: 'Supporting sources',
    contradictingBaseLabel: 'Contradicting sources',
    unknownsBaseLabel: 'Unknowns and limits',
    searchNotePrefix: 'Search record:',
    wouldChangePrefix: 'What would change this assessment:',
    contextSourcesPrefix: 'Additional context sources:',
    contestedCaveat: 'Marked as contested.',
    evidenceProfileLabel: 'Evidence profile',
    absenceRule: 'The absence of curated references establishes neither truth nor falsehood.',
    sourceBaseLabel: 'Source',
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
    claimRoleLabels: { core: 'Kernbehauptung', embellishment: 'Zusatzbehauptung' },
    claimRolePrefixes: { core: 'Zugeschriebene Kernbehauptung:', embellishment: 'Zugeschriebene Zusatzbehauptung:' },
    assessmentBaseLabel: 'Einordnung',
    assessmentPrefix: 'Einordnung:',
    supportingBaseLabel: 'Stützende Quellen',
    contradictingBaseLabel: 'Widersprechende Quellen',
    unknownsBaseLabel: 'Offene Fragen & Grenzen',
    searchNotePrefix: 'Suchnotiz:',
    wouldChangePrefix: 'Was diese Einordnung ändern würde:',
    contextSourcesPrefix: 'Einordnende Quellen:',
    contestedCaveat: 'Als umstritten gekennzeichnet.',
    evidenceProfileLabel: 'Evidenzprofil',
    absenceRule: 'Das Fehlen kuratierter Quellen belegt weder Wahrheit noch Falschheit.',
    sourceBaseLabel: 'Quelle',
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
    .replace(/(?:https?:\/\/|\bwww\.)[^\s)]+?(?=[.,;:!?)]*(?:\s|$))/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:!?)])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickLocalized(ctx: NarrationContext, pair: LocalizedPair): string {
  return sanitizeForSpeech(ctx.language === 'de' ? (pair.de ?? pair.en ?? '') : (pair.en ?? pair.de ?? ''));
}

function joinParts(parts: readonly (string | undefined | null | false)[]): string {
  return parts
    .filter((part): part is string => Boolean(part && part.trim().length > 0))
    .map((part) => sanitizeForSpeech(part))
    .join(' ');
}

function describeSourceBrief(source: TheorySource, ctx: NarrationContext): string {
  const title = pickLocalized(ctx, { de: source.titleDe, en: source.titleEn });
  const meta = [source.publisher, source.publishedYear ? String(source.publishedYear) : ''].filter(Boolean).join(', ');
  const kind = source.kind ? ctx.strings.sourceKinds[source.kind] : '';
  const scope = pickLocalized(ctx, { de: source.claimScopeDe, en: source.claimScopeEn });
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

function buildHarmSection(theory: Theory, harm: DocumentedHarm, ctx: NarrationContext): NarrationSection {
  return {
    id: `${theory.id}-harm`,
    kind: 'documented_harm',
    label: ctx.strings.documentedHarmLabel,
    spokenText: joinParts([
      ctx.strings.documentedHarmPrefix,
      `${ctx.strings.harmedPrefix} ${pickLocalized(ctx, { de: harm.harmedDe, en: harm.harmedEn })}`,
      `${ctx.strings.responsiblePrefix} ${pickLocalized(ctx, { de: harm.responsibleDe, en: harm.responsibleEn })}`,
      `${ctx.strings.outcomePrefix} ${pickLocalized(ctx, { de: harm.outcomeDe, en: harm.outcomeEn })}`,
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
  entry: IndexedClaim,
  contextSources: readonly TheorySource[],
  ctx: NarrationContext,
): NarrationSection | null {
  const { claim, position } = entry;
  const searchNote = pickLocalized(ctx, { de: claim.searchNoteDe, en: claim.searchNoteEn });
  const wouldChange = pickLocalized(ctx, { de: claim.wouldChangeDe, en: claim.wouldChangeEn });
  const contextLine = contextSources.length > 0
    ? `${ctx.strings.contextSourcesPrefix} ${contextSources.map((s) => describeSourceBrief(s, ctx)).join(' ')}`
    : '';
  const body = joinParts([
    searchNote && `${ctx.strings.searchNotePrefix} ${searchNote}`,
    contextLine,
    wouldChange && `${ctx.strings.wouldChangePrefix} ${wouldChange}`,
  ]);
  if (!body) return null;
  const label = `${ctx.strings.unknownsBaseLabel} (${position})`;
  return {
    id: `${claim.id}-unknowns`,
    kind: 'unknowns',
    label,
    spokenText: joinParts([`${label}:`, body]),
    targetId: `claim-${claim.id}`,
    claimId: claim.id,
  };
}

function buildSingleClaimSections(entry: IndexedClaim, ctx: NarrationContext): NarrationSection[] {
  const { claim, position } = entry;
  const targetId = `claim-${claim.id}`;
  const { profile } = evaluateClaimEvidence(claim);
  const groups = partitionSources(claim.sources);

  const candidates: Array<NarrationSection | null> = [
    {
      id: `${claim.id}-claim`,
      kind: 'claim',
      label: `${ctx.strings.claimRoleLabels[claim.role]} ${position}`,
      spokenText: joinParts([
        ctx.strings.claimRolePrefixes[claim.role],
        pickLocalized(ctx, { de: claim.textDe, en: claim.textEn }),
      ]),
      targetId,
      claimId: claim.id,
    },
    {
      id: `${claim.id}-assessment`,
      kind: 'assessment',
      label: `${ctx.strings.assessmentBaseLabel} ${position}`,
      spokenText: joinParts([
        ctx.strings.assessmentPrefix,
        ctx.strings.claimResults[claim.result],
        ctx.strings.postures[profile.posture],
        pickLocalized(ctx, { de: claim.reasonDe, en: claim.reasonEn }),
      ]),
      targetId,
      claimId: claim.id,
    },
    buildDirectionSection({
      id: `${claim.id}-supporting`,
      kind: 'supporting',
      label: `${ctx.strings.supportingBaseLabel} (${position})`,
      sources: groups.supporting,
      targetId,
      claimId: claim.id,
      ctx,
    }),
    buildDirectionSection({
      id: `${claim.id}-contradicting`,
      kind: 'contradicting',
      label: `${ctx.strings.contradictingBaseLabel} (${position})`,
      sources: groups.contradicting,
      targetId,
      claimId: claim.id,
      ctx,
    }),
    buildUnknownsSection(entry, groups.context, ctx),
  ];

  return candidates.filter((section): section is NarrationSection => section !== null);
}

function buildUnassessedEvidenceSections(
  theory: Theory,
  references: readonly TheorySource[],
  ctx: NarrationContext,
): NarrationSection[] {
  const profile = evaluateTheoryEvidence(references);
  const groups = partitionSources(references);
  const candidates: Array<NarrationSection | null> = [
    {
      id: `${theory.id}-evidence-profile`,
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
      id: `${theory.id}-supporting`,
      kind: 'supporting',
      label: ctx.strings.supportingBaseLabel,
      sources: groups.supporting,
      targetId: 'curated-references',
      ctx,
    }),
    buildDirectionSection({
      id: `${theory.id}-contradicting`,
      kind: 'contradicting',
      label: ctx.strings.contradictingBaseLabel,
      sources: groups.contradicting,
      targetId: 'curated-references',
      ctx,
    }),
    groups.context.length > 0
      ? {
          id: `${theory.id}-context-sources`,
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

function buildReferenceSection(entry: IndexedReference, ctx: NarrationContext): NarrationSection {
  const { theory, source, position } = entry;
  const title = pickLocalized(ctx, { de: source.titleDe, en: source.titleEn });
  const meta = [source.authors, source.publisher, source.publishedYear ? String(source.publishedYear) : ''].filter(Boolean).join(', ');
  const kind = source.kind ? ctx.strings.sourceKinds[source.kind] : '';
  const relation = source.claimRelation ? ctx.strings.claimRelations[source.claimRelation] : '';
  const scope = pickLocalized(ctx, { de: source.claimScopeDe, en: source.claimScopeEn });
  const note = pickLocalized(ctx, { de: source.noteDe, en: source.noteEn });
  const limitations = pickLocalized(ctx, { de: source.limitationsDe, en: source.limitationsEn });
  const contested = source.verificationStatus === 'CONTESTED' ? ctx.strings.contestedCaveat : '';
  const label = `${ctx.strings.sourceBaseLabel} ${position}`;

  return {
    id: `${theory.id}-ref-${position}`,
    kind: 'sources',
    label,
    spokenText: joinParts([
      `${label}:`,
      `${[title, meta, kind].filter(Boolean).join(' — ')}.`,
      relation && `${relation}.`,
      contested,
      scope && `${ctx.strings.scopePrefix} ${scope}`,
      note,
      limitations && `${ctx.strings.limitationsPrefix} ${limitations}`,
    ]),
    targetId: `ref-${position}`,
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
    sections.push(buildHarmSection(theory, documentedHarm, ctx));
  }

  if (assessedClaims && assessedClaims.length > 0) {
    assessedClaims.forEach((claim, index) => {
      sections.push(...buildSingleClaimSections({ claim, position: index + 1 }, ctx));
    });
  } else {
    sections.push(...buildUnassessedEvidenceSections(theory, references, ctx));
  }

  if (includeFullReferences && references.length > 0) {
    references.forEach((source, index) => {
      sections.push(buildReferenceSection({ theory, source, position: index + 1 }, ctx));
    });
  }

  return sections;
}
