import type { AnalysisExecution, TheoryDetail } from '../types';

export const isByRules = (execution?: AnalysisExecution): boolean => execution?.actualEngine === 'deterministic-heuristic';

/** The closing note of an exported report. */
export const reportNotice = (byRules: boolean): string => (byRules ? 'services.hybrid.disclosureNotice' : 'factCheck.reportDisclaimer');

/** Rules only see whether sources are stored, not whether these support a claim, so they must not use the words of a model. */
export function evidenceStrength({ evidenceTier }: Partial<TheoryDetail>, byRules: boolean): { heading: string; label: string; text: string } | null {
  if (!evidenceTier) return null;
  const value = byRules
    ? `evidence.rules.${evidenceTier === 'INSUFFICIENT' ? 'unsupported' : 'notAssessed'}`
    : `evidence.tiers.${evidenceTier}`;
  return { heading: byRules ? 'evidence.rules.heading' : 'evidence.tierLabel', label: `${value}.label`, text: `${value}.text` };
}
