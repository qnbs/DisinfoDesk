// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { compressData, decompressData } from '@/services/db/compression';

describe('compression', () => {
  it('round-trips JSON via gzip', async () => {
    const payload = { id: 'test', nested: { values: [1, 2, 3] }, label: 'DisinfoDesk' };
    const compressed = await compressData(payload);
    expect(compressed).toBeInstanceOf(ArrayBuffer);
    expect(compressed.byteLength).toBeGreaterThan(0);

    const restored = await decompressData(compressed);
    expect(restored).toEqual(payload);
  });

  it('handles empty object', async () => {
    const compressed = await compressData({});
    const restored = await decompressData(compressed);
    expect(restored).toEqual({});
  });
});
