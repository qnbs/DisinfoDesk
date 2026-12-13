import React, { useMemo } from 'react';
import { Scale } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ClaimRelation, TheorySource } from '../../types';
import {
  evaluateTheoryEvidence,
  type ClaimRelationCounts,
  type EvidencePosture,
} from '../../utils/evidenceRubric';
import { SectionPanel, type SectionAccent } from '../ui/Common';

const POSTURE_ACCENT: Readonly<Record<EvidencePosture, SectionAccent>> = {
  NO_CURATED_SOURCES: 'neutral',
  SINGLE_SOURCE: 'cyan',
  COMPETING_EVIDENCE: 'amber',
  CONVERGENT_EVIDENCE: 'cyan',
  CONTEXT_ONLY: 'purple',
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

/**
 * Qualitative Evidence & Uncertainty Rubric panel (#144, #145, #153, #221).
 * Evaluates curated references on TheoryDetail without uncalibrated percentages, separating
 * evidence posture, directness, origin independence, claim roles, and explicit update triggers.
 */
export const EvidenceRubricPanel: React.FC<{ references?: readonly TheorySource[] }> = ({ references }) => {
  const { t } = useTranslation();
  const profile = useMemo(() => evaluateTheoryEvidence(references), [references]);

  return (
    <SectionPanel
      eyebrow={t('detail.rubric.eyebrow')}
      title={t('detail.rubric.title')}
      subtitle={t(`detail.rubric.posture.${profile.posture}.description`)}
      icon={Scale}
      accent={POSTURE_ACCENT[profile.posture]}
      badge={(
        <span className="rounded-md border border-slate-700 bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-slate-200 uppercase">
          {t(`detail.rubric.posture.${profile.posture}.label`)}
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
  );
};
