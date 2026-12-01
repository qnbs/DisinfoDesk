import type { TheoryDetail } from '../types';

type Translate = (key: string) => string;

/** The parts of an analysis in a fixed order, evidence in favour first, each with its heading. */
export function analysisFindings(detail: Partial<TheoryDetail>, t: Translate): string[] {
  const { claims = [], evidenceTier } = detail;
  const parts: [string, string | undefined][] = [
    ['evidence.claims', claims.map((claim, i) => `(${i + 1}) ${claim}`).join(' ')],
    ['evidence.evidenceFor', detail.evidenceFor],
    ['evidence.evidenceAgainst', detail.debunking],
    ['evidence.experts', detail.scientificConsensus],
    ['evidence.uncertainty', detail.uncertainty],
    ['evidence.tierLabel', evidenceTier && t(`evidence.tiers.${evidenceTier}.label`)],
  ];
  return parts.flatMap(([key, text]) => (text && text !== '-' ? [`${t(key)}: ${text}`] : []));
}
