import { describe, expect, it } from 'vitest';
import { isOutdated, toTheoryDetail } from '../../services/analysisResult';
import { PROMPT_VERSION } from '../../services/prompts';
import { getStaticTheories } from '../../utils/theoryCatalog';

const theory = getStaticTheories('en')[0];
const full = {
  claims: ['First claim', 'Second claim'], fullDescription: 'D', originStory: 'O', evidenceFor: 'F',
  evidenceAgainst: 'A', expertView: 'E', uncertainty: 'U', evidenceTier: 'LIMITED',
};
const from = (value: unknown) =>
  toTheoryDetail(theory, { text: typeof value === 'string' ? value : JSON.stringify(value), provider: 'anthropic', model: 'm' });

describe('toTheoryDetail', () => {
  it('takes over all parts', () => {
    expect(from(full)).toMatchObject({
      id: theory.id, claims: full.claims, fullDescription: 'D', originStory: 'O', evidenceFor: 'F', debunking: 'A',
      scientificConsensus: 'E', uncertainty: 'U', evidenceTier: 'LIMITED', sources: [],
    });
  });

  it('records where the answer comes from', () => {
    expect(from(full).origin).toEqual({ provider: 'anthropic', model: 'm', promptVersion: PROMPT_VERSION, retrieved: false });
    const sources = [{ title: 'P', url: 'https://example.org', sourceType: 'WEB', provenance: 'RETRIEVED' }] as const;
    expect(toTheoryDetail(theory, { text: JSON.stringify(full), provider: 'gemini', model: 'm', sources: [...sources] }).origin?.retrieved).toBe(true);
  });

  it.each([undefined, null, '', 'TRUE', 'strong', 'VERIFIED', 5, ['STRONG']])('makes no assessment out of the value %j', (evidenceTier) => {
    expect(from({ ...full, evidenceTier }).evidenceTier).toBe('INSUFFICIENT');
  });

  it.each(['originStory', 'evidenceFor', 'evidenceAgainst', 'expertView', 'uncertainty'])('marks a missing %s instead of filling it in', (key) => {
    const detail = from({ ...full, [key]: undefined });
    expect(Object.values(detail).filter((value) => value === '-')).toHaveLength(1);
    expect(JSON.stringify(detail)).not.toMatch(/No data|No debunking|Unknown|unknown\./);
  });

  it.each(['not json', '[]', 'null', '{}', '{"fullDescription":""}', '{"evidenceTier":"STRONG"}'])('shows the answer %s as it is, without an assessment', (text) => {
    expect(from(text)).toMatchObject({ fullDescription: text, evidenceTier: 'INSUFFICIENT', debunking: '-', evidenceFor: '-', claims: [] });
  });

  it('ignores sources that the model names', () => {
    expect(from({ ...full, sources: ['Journal of Nonexistent Studies', { title: 'X', url: 'https://example.org' }] }).sources).toEqual([]);
  });

  it('reads JSON inside a Markdown block', () => {
    expect(from('```json\n' + JSON.stringify(full) + '\n```').evidenceTier).toBe('LIMITED');
  });

  it('removes active content', () => {
    const detail = from({ ...full, fullDescription: 'D<script>x</script>', claims: ['<b>Claim</b>', '', 7, 'Second'] });
    expect(detail.fullDescription).toBe('D');
    expect(detail.claims).toEqual([]);
    expect(from({ ...full, claims: ['<b>Claim</b>'] }).claims).toEqual(['Claim']);
  });
});

describe('isOutdated', () => {
  it('recognizes analyses of earlier methods', () => {
    const detail = from(full);
    expect(isOutdated(detail)).toBe(false);
    expect(isOutdated({ ...detail, origin: undefined })).toBe(true);
    expect(isOutdated({ ...detail, origin: { ...detail.origin!, promptVersion: PROMPT_VERSION - 1 } })).toBe(true);
  });
});
