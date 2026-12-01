import { describe, expect, it } from 'vitest';
import { isFramed } from '@/utils/framing';

describe('isFramed', () => {
  it('is false in a tab of its own', () => {
    expect(isFramed()).toBe(false);
  });

  it('is true in a frame', () => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    expect(isFramed(frame.contentWindow!)).toBe(true);
    frame.remove();
  });

  it('reads nothing from a page of another origin, which browsers would refuse', () => {
    const refuse = { get() { throw new DOMException('cross-origin', 'SecurityError'); } };
    const top = new Proxy({}, refuse) as Window;
    expect(isFramed({ top, self: window } as Pick<Window, 'top' | 'self'>)).toBe(true);
  });
});
