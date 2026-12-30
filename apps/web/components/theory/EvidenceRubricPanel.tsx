import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Layers,
  Scale,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ClaimRelation, TheoryClaim, TheorySource } from '../../types';
import {
  evaluateTheoryEvidence,
  type ClaimRelationCounts,
  type EvidencePosture,
} from '../../utils/evidenceRubric';
import { SectionPanel, type SectionAccent } from '../ui/Common';

interface PostureDisplayMeta {
  readonly accent: SectionAccent;
  readonly icon: React.ElementType;
  readonly badgeTone: string;
}

const POSTURE_META: Readonly<Record<EvidencePosture, PostureDisplayMeta>> = {
  NO_CURATED_SOURCES: {
    accent: 'neutral',
    icon: HelpCircle,
    badgeTone: 'border-slate-700 bg-slate-900/85 text-slate-200',
  },
  SINGLE_SUPPORT: {
    accent: 'cyan',
    icon: CheckCircle2,
    badgeTone: 'border-emerald-500/45 bg-slate-900/85 text-emerald-300',
  },
  SINGLE_REFUTATION: {
    accent: 'amber',
    icon: XCircle,
    badgeTone: 'border-rose-500/45 bg-slate-900/85 text-rose-300',
  },
  COMPETING_EVIDENCE: {
    accent: 'amber',
    icon: AlertTriangle,
    badgeTone: 'border-amber-500/45 bg-slate-900/85 text-amber-300',
  },
  CONVERGENT_SUPPORT: {
    accent: 'cyan',
    icon: CheckCircle2,
    badgeTone: 'border-emerald-500/50 bg-slate-900/85 text-emerald-300',
  },
  CONVERGENT_REFUTATION: {
    accent: 'amber',
    icon: XCircle,
    badgeTone: 'border-rose-500/50 bg-slate-900/85 text-rose-300',
  },
  CONTEXT_ONLY: {
    accent: 'purple',
    icon: BookOpen,
    badgeTone: 'border-purple-500/45 bg-slate-900/85 text-purple-300',
  },
  SEPARATED_BY_CLAIM: {
    accent: 'cyan',
    icon: Layers,
    badgeTone: 'border-cyan-500/45 bg-slate-900/85 text-cyan-300',
  },
};

const RELATION_ORDER: readonly ClaimRelation[] = [
  'supports',
  'refutes',
  'contextualizes',
  'documents_narrative',
  'lead',
];

const RelationSummary: React.FC<{ counts: ClaimRelationCounts; total: number }> = ({ counts, total }) => {
  const { t } = useTranslation();
  const active = RELATION_ORDER.filter((key) => counts[key] > 0);
  if (total === 0 || active.length === 0) {
    return <p className="font-mono text-xs text-slate-300">{t('detail.rubric.relationsNone')}</p>;
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {active.map((key) => (
        <li
          key={key}
          className="rounded-md border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-200"
        >
          {t(`detail.claimRelation.${key}`)}: {counts[key]}
        </li>
      ))}
    </ul>
  );
};

interface RubricCellProps {
  readonly label: string;
  readonly children: React.ReactNode;
}

const RubricCell: React.FC<RubricCellProps> = ({ label, children }) => (
  <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3">
    <p className="mb-1 font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">{label}</p>
    {children}
  </div>
);

interface EvidenceRubricPanelProps {
  readonly references?: readonly TheorySource[];
  readonly assessedClaims?: readonly TheoryClaim[];
}

/**
 * Qualitative Evidence & Uncertainty Rubric panel (#144, #145, #153, #221, #569).
 * Evaluates curated references and optional assessed claims with explicit directional labels
 * distinguishable without color, without uncalibrated percentages.
 */
export const EvidenceRubricPanel: React.FC<EvidenceRubricPanelProps> = ({ references, assessedClaims }) => {
  const { t } = useTranslation();
  const profile = useMemo(
    () => evaluateTheoryEvidence(references, assessedClaims),
    [references, assessedClaims],
  );
  const meta = POSTURE_META[profile.posture];
  const PostureIcon = meta.icon;

  return (
    <div id="evidence-rubric" tabIndex={-1} className="scroll-mt-6 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-cyan">
      <SectionPanel
      eyebrow={t('detail.rubric.eyebrow')}
      title={t('detail.rubric.title')}
      subtitle={t(`detail.rubric.posture.${profile.posture}.description`)}
      icon={Scale}
      accent={meta.accent}
      badge={(
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider uppercase ${meta.badgeTone}`}
        >
          <PostureIcon size={12} aria-hidden="true" className="shrink-0" />
          <span>{t(`detail.rubric.posture.${profile.posture}.label`)}</span>
        </span>
      )}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <RubricCell label={t('detail.rubric.directnessLabel')}>
            <p className="text-xs font-semibold text-slate-100">
              {t(`detail.rubric.directness.${profile.directness}`)}
            </p>
          </RubricCell>
          <RubricCell label={t('detail.rubric.independenceLabel')}>
            <p className="text-xs font-semibold text-slate-100">
              {t(`detail.rubric.independence.${profile.independence}`, {
                origins: profile.distinctOriginCount,
                sources: profile.curatedCount,
              })}
            </p>
          </RubricCell>
          <RubricCell label={t('detail.rubric.relationsLabel')}>
            <RelationSummary counts={profile.relationCounts} total={profile.curatedCount} />
          </RubricCell>
        </div>

        <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3.5">
          <p className="mb-2 font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            {t('detail.rubric.updateTriggersTitle')}
          </p>
          <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
            {profile.updateTriggers.map((trigger) => (
              <li key={trigger}>{t(`detail.rubric.triggers.${trigger}`)}</li>
            ))}
          </ul>
          <p className="mt-2.5 border-t border-slate-800/80 pt-2 text-[11px] leading-relaxed text-slate-400">
            {t('detail.rubric.absenceRule')}
          </p>
        </div>
      </div>
    </SectionPanel>
    </div>
  );
};
