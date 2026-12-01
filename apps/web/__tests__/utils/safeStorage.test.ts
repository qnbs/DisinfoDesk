import { afterEach, describe, expect, it, vi } from 'vitest';
import { readItem, writeItem } from '../../utils/safeStorage';

const blocked = () => {
  throw new DOMException('blocked', 'SecurityError');
};

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('safeStorage', () => {
  it('reads and writes', () => {
    writeItem('a', '1');
    expect(readItem('a')).toBe('1');
    expect(readItem('b')).toBeNull();
  });

  it('does not fail if access to storage is refused', () => {
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(readItem('a')).toBeNull();
    expect(() => writeItem('a', '1')).not.toThrow();
  });

  it('does not fail if there is no storage', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readItem('a')).toBeNull();
    expect(() => writeItem('a', '1')).not.toThrow();
  });
});
