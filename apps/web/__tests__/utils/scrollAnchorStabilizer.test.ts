import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeAnchorScrollTop,
  startAnchorStabilization,
} from '@/utils/scrollAnchorStabilizer';

function createFixture(initialAnchorTop: number) {
  const container = document.createElement('div');
  const content = document.createElement('div');
  const anchor = document.createElement('article');
  anchor.dataset.navigationAnchor = 'card-7';
  content.appendChild(anchor);
  container.appendChild(content);
  document.body.appendChild(container);

  let anchorOffsetTop = initialAnchorTop;
  Object.defineProperty(container, 'offsetTop', { configurable: true, get: () => 0 });
  Object.defineProperty(container, 'clientTop', { configurable: true, get: () => 0 });
  Object.defineProperty(anchor, 'offsetTop', { configurable: true, get: () => anchorOffsetTop });
  Object.defineProperty(anchor, 'offsetParent', { configurable: true, get: () => container });

  return {
    container,
    content,
    anchor,
    setAnchorTop: (next: number) => {
      anchorOffsetTop = next;
    },
  };
}

describe('scrollAnchorStabilizer (#471)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      return window.setTimeout(() => cb(performance.now()), 16);
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id: number) => {
      window.clearTimeout(id);
    });
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('re-aligns container scrollTop when a post-mount image load shifts the restored anchor', () => {
    const { container, anchor, setAnchorTop } = createFixture(500);
    container.scrollTop = 400; // anchor viewport offset = 100
    const onAdjust = vi.fn();

    const stop = startAnchorStabilization({
      container,
      target: { anchorId: 'card-7', anchorOffset: 100, fallbackScrollTop: 400 },
      onAdjust,
    });

    // Simulate lazy image above the card expanding layout by +180px
    setAnchorTop(680);
    const img = document.createElement('img');
    anchor.appendChild(img);
    img.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);

    expect(container.scrollTop).toBe(580);
    expect(onAdjust).toHaveBeenCalledWith(580);
    stop();
  });

  it('ignores sub-tolerance drift within 2px', () => {
    const { container, anchor, setAnchorTop } = createFixture(500);
    container.scrollTop = 400;
    const onAdjust = vi.fn();

    const stop = startAnchorStabilization({
      container,
      target: { anchorId: 'card-7', anchorOffset: 100, fallbackScrollTop: 400 },
      onAdjust,
    });

    setAnchorTop(501);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);

    expect(container.scrollTop).toBe(400);
    expect(onAdjust).not.toHaveBeenCalled();
    stop();
  });

  it('cancels immediately on user wheel input so later layout reflow never fights user scrolling', () => {
    const { container, anchor, setAnchorTop } = createFixture(500);
    container.scrollTop = 400;
    const onAdjust = vi.fn();

    startAnchorStabilization({
      container,
      target: { anchorId: 'card-7', anchorOffset: 100, fallbackScrollTop: 400 },
      onAdjust,
    });

    container.dispatchEvent(new WheelEvent('wheel'));
    container.scrollTop = 250;
    setAnchorTop(720);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);

    expect(container.scrollTop).toBe(250);
    expect(onAdjust).not.toHaveBeenCalled();
  });

  it('cancels immediately on navigation keydown and stops automatically after the bounded settling window', () => {
    const { container, anchor, setAnchorTop } = createFixture(500);
    container.scrollTop = 400;
    const onAdjust = vi.fn();

    startAnchorStabilization({
      container,
      target: { anchorId: 'card-7', anchorOffset: 100, fallbackScrollTop: 400 },
      windowMs: 600,
      onAdjust,
    });

    vi.advanceTimersByTime(650);
    setAnchorTop(700);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);

    expect(container.scrollTop).toBe(400);
    expect(onAdjust).not.toHaveBeenCalled();

    // Also verify immediate cancellation on ArrowDown keydown inside active window
    const onAdjustKey = vi.fn();
    startAnchorStabilization({
      container,
      target: { anchorId: 'card-7', anchorOffset: 100, fallbackScrollTop: 400 },
      onAdjust: onAdjustKey,
    });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    setAnchorTop(820);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);
    expect(onAdjustKey).not.toHaveBeenCalled();
  });

  it('falls back to saved pixel offset when the anchor is not in the DOM', () => {
    const { container } = createFixture(500);
    expect(computeAnchorScrollTop(container, {
      anchorId: 'missing-id',
      anchorOffset: 100,
      fallbackScrollTop: 325,
    })).toBe(325);
  });

  it('continues stabilizing after clamped scrollTop and browser-initiated native scroll anchoring, but stops on manual scroll away from anchor', () => {
    const { container, anchor, setAnchorTop } = createFixture(500);
    let currentScroll = 400;
    let maxScroll = 450;
    Object.defineProperty(container, 'scrollTop', {
      configurable: true,
      get: () => currentScroll,
      set: (value: number) => {
        currentScroll = Math.min(value, maxScroll);
      },
    });
    const onAdjust = vi.fn();

    const stop = startAnchorStabilization({
      container,
      target: { anchorId: 'card-7', anchorOffset: 100, fallbackScrollTop: 400 },
      onAdjust,
    });

    // 1. Clamped correction: requested 580, browser clamps to 450 -> scroll event must NOT stop stabilization
    setAnchorTop(680);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);
    expect(container.scrollTop).toBe(450);
    container.dispatchEvent(new Event('scroll'));

    // 2. Native scroll anchoring keeps anchor aligned when content expands further
    maxScroll = 900;
    setAnchorTop(760);
    container.scrollTop = 660;
    container.dispatchEvent(new Event('scroll'));

    // 3. Subsequent reflow still adjusts cleanly because stabilization remained active
    setAnchorTop(820);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);
    expect(container.scrollTop).toBe(720);

    // 4. Manual scroll away from anchor immediately stops stabilization
    container.scrollTop = 120;
    container.dispatchEvent(new Event('scroll'));
    setAnchorTop(940);
    anchor.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(32);
    expect(container.scrollTop).toBe(120);
    stop();
  });
});
