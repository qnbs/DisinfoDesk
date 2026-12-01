import { describe, expect, it } from 'vitest';
import { mediaPath, theoryPath } from '@/utils/analysisLinks';

describe('links to what an analysis is about', () => {
  it.each([['t1', '/archive/t1'], ['fc_t1_1780000000000', '/archive/t1'], ['custom_1a2b', '/archive/custom_1a2b']])('theory record %s', (id, path) => {
    expect(theoryPath({ id })).toBe(path);
  });

  it('prefers the id that the analysis itself contains', () => {
    expect(theoryPath({ id: 'fc_x_1', data: { id: 'custom_1_2' } })).toBe('/archive/custom_1_2');
  });

  it.each([['m1', '/media/m1'], ['ma_m1_1780000000000', '/media/m1']])('media record %s', (id, path) => {
    expect(mediaPath({ id })).toBe(path);
  });
});
