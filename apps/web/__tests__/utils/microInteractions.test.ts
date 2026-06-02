import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { playSound, haptic } from '../../utils/microInteractions';

describe('microInteractions', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'vibrate', {
      value: vi.fn().mockReturnValue(true),
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('playSound is a no-op when sound is disabled', () => {
    expect(() => playSound('click', false)).not.toThrow();
  });

  it('haptic calls navigator.vibrate with pattern', () => {
    haptic('medium');
    expect(navigator.vibrate).toHaveBeenCalledWith([15]);
  });

  it('haptic ignores missing vibrate API', () => {
    Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true });
    expect(() => haptic('light')).not.toThrow();
  });
});
