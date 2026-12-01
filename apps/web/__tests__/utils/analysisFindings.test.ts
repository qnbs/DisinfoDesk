import { describe, expect, it } from 'vitest';
import { analysisFindings } from '../../utils/analysisFindings';

const t = (key: string) => key.split('.')[1];

describe('analysisFindings', () => {
  it('lists evidence in favour first, each part with its heading', () => {
    const detail = { evidenceFor: 'F', debunking: 'A', scientificConsensus: 'E', uncertainty: 'U' };
    expect(analysisFindings(detail, t)).toEqual(['evidenceFor: F', 'evidenceAgainst: A', 'experts: E', 'uncertainty: U']);
  });

  it('leaves out what is missing', () => {
    expect(analysisFindings({ debunking: '-', scientificConsensus: '', uncertainty: 'U' }, t)).toEqual(['uncertainty: U']);
    expect(analysisFindings({}, t)).toEqual([]);
  });
});
