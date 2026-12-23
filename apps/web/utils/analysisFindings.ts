import type { TheoryDetail } from '../types';
import { evidenceStrength } from './evidenceStrength';

type Translate = (key: string) => string;

/** The parts of an analysis in a fixed order, evidence in favour first, each with its heading. */
export function analysisFindings(detail: Partial<TheoryDetail>, t: Translate, byRules = false): string[] {
  const { claims = [] } = detail;
  const strength = evidenceStrength(detail, byRules);
  const parts: [string, string | undefined][] = [
    ['evidence.claims', claims.map((claim, i) => `(${i + 1}) ${claim}`).join(' ')],
    ['evidence.evidenceFor', detail.evidenceFor],
    ['evidence.evidenceAgainst', detail.debunking],
    ['evidence.experts', detail.scientificConsensus],
    ['evidence.uncertainty', detail.uncertainty],
  ];
  if (strength) parts.push([strength.heading, t(strength.label)]);
  return parts.flatMap(([key, text]) => (text && text !== '-' ? [`${t(key)}: ${text}`] : []));
}
