import { afterEach, describe, expect, it, vi } from 'vitest';
import { isVaultOverlayViewport, VAULT_OVERLAY_MEDIA_QUERY } from '@/utils/vaultRecords';

describe('Vault overlay viewport', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [767, true],
    [900, true],
    [1023, true],
    [1023.5, true],
    [1024, false],
  ])('uses the overlay layout through %spx', (width, expected) => {
    const matchMedia = vi.fn().mockReturnValue({ matches: width < 1024 });
    vi.stubGlobal('window', { matchMedia });

    expect(isVaultOverlayViewport()).toBe(expected);
    expect(matchMedia).toHaveBeenCalledWith(VAULT_OVERLAY_MEDIA_QUERY);
  });
});
