import { describe, expect, it } from 'vitest';
import { getCollectionReturnLocation } from '@/hooks/useCollectionRestoration';

describe('getCollectionReturnLocation', () => {
  it.each([
    ['archive', '/archive/'],
    ['archive', '/archive/?view=list'],
    ['authors', '/authors/'],
    ['authors', '/authors/?category=history'],
    ['media', '/media'],
    ['media', '/media/'],
    ['media', '/media/?type=movie'],
  ] as const)('accepts the %s collection identity %s', (route, identity) => {
    expect(getCollectionReturnLocation({
      disinfoDeskCollectionReturn: { route, entryKey: 'entry', identity },
    })).toEqual({ route, entryKey: 'entry', identity });
  });

  it.each([
    ['archive', '/archive/item'],
    ['authors', '/authors/profile'],
    ['media', '/media/item-1'],
    ['archive', '/authors/'],
    ['media', '/archive/'],
  ] as const)('rejects unsupported %s identity %s', (route, identity) => {
    expect(getCollectionReturnLocation({
      disinfoDeskCollectionReturn: { route, entryKey: 'entry', identity },
    })).toBeUndefined();
  });
});
