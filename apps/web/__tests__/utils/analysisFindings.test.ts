import { describe, expect, it } from 'vitest';
import { analysisFindings } from '../../utils/analysisFindings';

const t = (key: string) => key.split('.')[1];

describe('analysisFindings', () => {
  it('lists evidence in favour first, each part with its heading', () => {
    const detail = { evidenceFor: 'F', debunking: 'A', scientificConsensus: 'E', uncertainty: 'U' };
    expect(analysisFindings(detail, t)).toEqual(['evidenceFor: F', 'evidenceAgainst: A', 'experts: E', 'uncertainty: U']);
  });

  it('contains the claims and the strength of the evidence', () => {
    expect(analysisFindings({ claims: ['A', 'B'], uncertainty: 'U', evidenceTier: 'LIMITED' }, t)).toEqual(['claims: (1) A (2) B', 'uncertainty: U', 'tierLabel: tiers']);
  });

  it.each([['LIMITED', 'notAssessed'], ['INSUFFICIENT', 'unsupported']] as const)('does not pass off %s by rules as the judgement of a model', (evidenceTier, value) => {
    expect(analysisFindings({ evidenceTier }, (key) => key, true)).toEqual([`evidence.rules.heading: evidence.rules.${value}.label`]);
  });

  it('leaves out what is missing', () => {
    expect(analysisFindings({ debunking: '-', scientificConsensus: '', uncertainty: 'U' }, t)).toEqual(['uncertainty: U']);
    expect(analysisFindings({}, t)).toEqual([]);
  });
});
