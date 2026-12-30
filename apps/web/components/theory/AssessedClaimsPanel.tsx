import React from 'react';
import {
  BookMarked,
  CheckCircle2,
  CircleSlash,
  Clock,
  Compass,
  ExternalLink,
  FileCheck2,
  GitBranch,
  HelpCircle,
  Layers,
  Scale,
  SearchX,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  ClaimResult,
  ClaimRole,
  Language,
  TheoryClaim,
  TheoryEntryType,
  TheorySource,
} from '../../types';
import { evaluateClaimEvidence } from '../../utils/evidenceRubric';
import { toWebUrl } from '../../utils/sourceAttribution';
import { SectionPanel, type SectionAccent } from '../ui/Common';

interface BadgeMeta {
  readonly icon: React.ElementType;
  readonly tone: string;
}

const ENTRY_TYPE_META: Readonly<Record<TheoryEntryType, BadgeMeta & { readonly accent: SectionAccent }>> = {
  documented_case: {
    icon: FileCheck2,
    tone: 'border-emerald-500/45 bg-slate-900/85 text-emerald-300',
    accent: 'cyan',
  },
  true_core: {
    icon: Layers,
    tone: 'border-cyan-500/45 bg-slate-900/85 text-cyan-300',
    accent: 'cyan',
  },
  open_question: {
    icon: HelpCircle,
    tone: 'border-amber-500/45 bg-slate-900/85 text-amber-300',
    accent: 'amber',
  },
  without_evidence: {
    icon: XCircle,
    tone: 'border-rose-500/45 bg-slate-900/85 text-rose-300',
    accent: 'neutral',
  },
  belief_and_worldview: {
    icon: Compass,
    tone: 'border-purple-500/45 bg-slate-900/85 text-purple-300',
    accent: 'purple',
  },
  legend: {
    icon: BookMarked,
    tone: 'border-slate-600 bg-slate-900/85 text-slate-200',
    accent: 'neutral',
  },
};

const RESULT_META: Readonly<Record<ClaimResult, BadgeMeta>> = {
  documented: {
    icon: CheckCircle2,
    tone: 'border-emerald-500/50 bg-slate-900/85 text-emerald-300',
  },
  disputed: {
    icon: Scale,
    tone: 'border-amber-500/50 bg-slate-900/85 text-amber-300',
  },
  unsupported: {
    icon: SearchX,
    tone: 'border-orange-500/45 bg-slate-900/85 text-orange-300',
  },
  refuted: {
    icon: XCircle,
    tone: 'border-rose-500/50 bg-slate-900/85 text-rose-300',
  },
  untestable: {
    icon: CircleSlash,
    tone: 'border-purple-500/45 bg-slate-900/85 text-purple-300',
  },
  pending: {
    icon: Clock,
    tone: 'border-slate-700 bg-slate-900/85 text-slate-200',
  },
};

const ROLE_META: Readonly<Record<ClaimRole, BadgeMeta>> = {
  core: {
    icon: Target,
    tone: 'border-cyan-500/40 bg-slate-950/80 text-cyan-300',
  },
  embellishment: {
    icon: Sparkles,
    tone: 'border-slate-700 bg-slate-950/80 text-slate-300',
  },
};

function pickText(language: Language, de?: string, en?: string): string {
  return language === 'de' ? (de ?? en ?? '') : (en ?? de ?? '');
}

const SourceTitleLink: React.FC<{ url: string; title: string }> = ({ url, title }) => {
  const safeUrl = toWebUrl(url);
  if (!safeUrl) {
    return <span className="min-w-0 break-words font-medium text-slate-100">{title}</span>;
  }
  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-w-0 items-start gap-1.5 break-words font-medium text-slate-100 underline decoration-slate-600 underline-offset-2 hover:text-accent-cyan"
    >
      <span>{title}</span>
      <ExternalLink size={12} aria-hidden="true" className="mt-0.5 shrink-0 text-slate-400" />
    </a>
  );
};

const SourceQualificationNotes: React.FC<{ source: TheorySource; language: Language }> = ({ source, language }) => {
  const { t } = useTranslation();
  const claimScope = pickText(language, source.claimScopeDe, source.claimScopeEn);
  const note = pickText(language, source.noteDe, source.noteEn);
  const limitations = pickText(language, source.limitationsDe, source.limitationsEn);
  if (![claimScope, note, limitations].some(Boolean)) return null;

  return (
    <div className="space-y-1 border-t border-slate-800/70 pt-1.5 text-[11px] leading-relaxed text-slate-300">
      {claimScope && (
        <p>
          <strong className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            {t('detail.claimScopeLabel')}:{' '}
          </strong>
          {claimScope}
        </p>
      )}
      {note && <p>{note}</p>}
      {limitations && (
        <p className="text-slate-400">
          <strong className="font-mono text-[10px] tracking-wider uppercase">
            {t('detail.sourceLimitationsLabel')}:{' '}
          </strong>
          {limitations}
        </p>
      )}
    </div>
  );
};

const ClaimSourceList: React.FC<{ sources: readonly TheorySource[]; language: Language }> = ({ sources, language }) => {
  const { t } = useTranslation();
  if (sources.length === 0) {
    return <p className="font-mono text-[11px] text-slate-400">{t('detail.claims.noClaimSources')}</p>;
  }
  return (
    <ul className="space-y-1.5">
      {sources.map((source) => {
        const title = pickText(language, source.titleDe, source.titleEn);
        const meta = [source.publisher, source.publishedYear].filter(Boolean).join(', ');
        return (
          <li
            key={source.url}
            className="space-y-1.5 rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-2 text-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <SourceTitleLink url={source.url} title={title} />
              <span className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-400">
                {meta && <span>{meta}</span>}
                {source.kind && (
                  <span className="rounded border border-slate-700/80 bg-slate-900/80 px-1.5 py-0.5 text-slate-300">
                    {t(`detail.sourceKind.${source.kind}`)}
                  </span>
                )}
                {source.claimRelation && (
                  <span className="rounded border border-slate-700/80 bg-slate-900/80 px-1.5 py-0.5 text-slate-200">
                    {t(`detail.claimRelation.${source.claimRelation}`)}
                  </span>
                )}
              </span>
            </div>
            <SourceQualificationNotes source={source} language={language} />
          </li>
        );
      })}
    </ul>
  );
};

const ClaimCard: React.FC<{ claim: TheoryClaim; language: Language }> = ({ claim, language }) => {
  const { t } = useTranslation();
  const roleMeta = ROLE_META[claim.role];
  const resultMeta = RESULT_META[claim.result];
  const RoleIcon = roleMeta.icon;
  const ResultIcon = resultMeta.icon;
  const { profile } = evaluateClaimEvidence(claim);

  const statement = pickText(language, claim.textDe, claim.textEn);
  const reason = pickText(language, claim.reasonDe, claim.reasonEn);
  const wouldChange = pickText(language, claim.wouldChangeDe, claim.wouldChangeEn);
  const searchNote = pickText(language, claim.searchNoteDe, claim.searchNoteEn);

  return (
    <li
      id={`claim-${claim.id}`}
      tabIndex={-1}
      className="scroll-mt-6 rounded-xl border border-slate-800/90 bg-slate-900/55 p-4 space-y-3 focus:outline-none focus:ring-2 focus:ring-accent-cyan"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${roleMeta.tone}`}
          >
            <RoleIcon size={12} aria-hidden="true" className="shrink-0" />
            <span>{t(`detail.claims.role.${claim.role}`)}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${resultMeta.tone}`}
          >
            <ResultIcon size={12} aria-hidden="true" className="shrink-0" />
            <span>{t(`detail.claims.result.${claim.result}`)}</span>
          </span>
        </div>
        <span className="rounded-md border border-slate-700/80 bg-slate-950/75 px-2 py-0.5 font-mono text-[10px] text-slate-300">
          {t(`detail.rubric.posture.${profile.posture}.label`)}
        </span>
      </div>

      <p className="text-sm font-semibold leading-snug text-slate-100">{statement}</p>
      <p className="text-xs leading-relaxed text-slate-300">{reason}</p>

      {searchNote && (
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
          <span className="font-mono text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            {t('detail.claims.searchNoteLabel')}:{' '}
          </span>
          {searchNote}
        </div>
      )}

      <div className="space-y-1.5">
        <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          {t('detail.claims.sourcesLabel')}
        </p>
        <ClaimSourceList sources={claim.sources} language={language} />
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
        <p className="leading-relaxed">
          <span className="font-mono text-[10px] font-bold tracking-wider uppercase">
            {t('detail.claims.wouldChangeLabel')}:{' '}
          </span>
          {wouldChange}
        </p>
        {claim.checkedOn && (
          <span className="shrink-0 font-mono text-[10px] tabular-nums">
            {t('detail.claims.checkedOnLabel', { date: claim.checkedOn })}
          </span>
        )}
      </div>
    </li>
  );
};

interface AssessedClaimsPanelProps {
  readonly entryType?: TheoryEntryType;
  readonly assessedClaims?: readonly TheoryClaim[];
  readonly language: Language;
}

const EntryTypeBadge: React.FC<{ entryType?: TheoryEntryType }> = ({ entryType }) => {
  const { t } = useTranslation();
  if (!entryType) return null;
  const entryMeta = ENTRY_TYPE_META[entryType];
  const EntryIcon = entryMeta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider uppercase ${entryMeta.tone}`}
    >
      <EntryIcon size={12} aria-hidden="true" className="shrink-0" />
      <span>{t(`detail.entryType.${entryType}.label`)}</span>
    </span>
  );
};

/**
 * Renders Step 6 per-claim assessments (#145, #146, #153, #569), separating core claims
 * from embellishments with non-color-only badges, per-claim direction, and linked sources.
 */
export const AssessedClaimsPanel: React.FC<AssessedClaimsPanelProps> = ({
  entryType,
  assessedClaims,
  language,
}) => {
  const { t } = useTranslation();
  if (!assessedClaims || assessedClaims.length === 0) return null;

  const subtitle = entryType ? t(`detail.entryType.${entryType}.description`) : t('detail.claims.subtitle');
  const accent = entryType ? ENTRY_TYPE_META[entryType].accent : 'cyan';

  return (
    <SectionPanel
      headingId="assessed-claims"
      eyebrow={t('detail.claims.eyebrow')}
      title={t('detail.claims.title')}
      subtitle={subtitle}
      icon={GitBranch}
      accent={accent}
      badge={entryType ? <EntryTypeBadge entryType={entryType} /> : undefined}
    >
      <ul className="space-y-3">
        {assessedClaims.map((claim) => (
          <ClaimCard key={claim.id} claim={claim} language={language} />
        ))}
      </ul>
    </SectionPanel>
  );
};
