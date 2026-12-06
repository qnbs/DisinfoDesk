/**
 * Bounded post-mount scroll-anchor stabilizer for restored collections (#471).
 *
 * After synchronous anchor restoration, async image loads, font swaps, or lazy
 * sub-sections can shift content above the restored item. This controller
 * observes container/content resize and capture-phase `load` events for a short
 * bounded window and re-aligns `scrollTop` without stealing focus. It cancels
 * immediately on the first user scroll or pointer/touch/keyboard navigation.
 */

export interface ScrollAnchorTarget {
  readonly anchorId: string;
  readonly anchorOffset: number;
  readonly fallbackScrollTop: number;
}

export interface StabilizerOptions {
  readonly container: HTMLElement;
  readonly target: ScrollAnchorTarget;
  readonly windowMs?: number;
  readonly tolerancePx?: number;
  readonly onAdjust?: (scrollTop: number) => void;
}

export const DEFAULT_SETTLE_WINDOW_MS = 1200;
export const DEFAULT_DRIFT_TOLERANCE_PX = 2;

const USER_SCROLL_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ',
]);

export function layoutTop(element: HTMLElement): number {
  let top = 0;
  let current: HTMLElement | null = element;
  while (current) {
    top += current.offsetTop;
    const offsetParent: Element | null = current.offsetParent;
    current = offsetParent instanceof HTMLElement ? offsetParent : null;
  }
  return top;
}

export function findNavigationAnchor(container: HTMLElement, anchorId: string): HTMLElement | null {
  const candidates = container.querySelectorAll<HTMLElement>('[data-navigation-anchor]');
  for (const item of candidates) {
    if (item.dataset.navigationAnchor === anchorId) return item;
  }
  return null;
}

export function computeAnchorScrollTop(container: HTMLElement, target: ScrollAnchorTarget): number {
  const anchor = findNavigationAnchor(container, target.anchorId);
  if (!anchor) return Math.max(0, target.fallbackScrollTop);
  const offset = layoutTop(anchor) - layoutTop(container) - container.clientTop - target.anchorOffset;
  return Math.max(0, offset);
}

function observeLayoutTargets(container: HTMLElement, onResize: () => void): ResizeObserver | null {
  if (typeof ResizeObserver !== 'function') return null;
  const observer = new ResizeObserver(onResize);
  observer.observe(container);
  if (container.firstElementChild) observer.observe(container.firstElementChild);
  return observer;
}

interface ListenerBindings {
  readonly container: HTMLElement;
  readonly onLoad: () => void;
  readonly onCancel: () => void;
  readonly onScroll: () => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

function attachStabilizerListeners({
  container,
  onLoad,
  onCancel,
  onScroll,
  onKeyDown,
}: ListenerBindings): () => void {
  container.addEventListener('load', onLoad, true);
  container.addEventListener('wheel', onCancel, { passive: true });
  container.addEventListener('touchstart', onCancel, { passive: true });
  container.addEventListener('pointerdown', onCancel, { passive: true });
  container.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKeyDown);

  return () => {
    container.removeEventListener('load', onLoad, true);
    container.removeEventListener('wheel', onCancel);
    container.removeEventListener('touchstart', onCancel);
    container.removeEventListener('pointerdown', onCancel);
    container.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onKeyDown);
  };
}

function computeAdjustedScrollTop(
  container: HTMLElement,
  target: ScrollAnchorTarget,
  tolerancePx: number,
): number | null {
  const nextTop = computeAnchorScrollTop(container, target);
  return Math.abs(container.scrollTop - nextTop) > tolerancePx ? nextTop : null;
}

function isExpectedOrAnchoredScroll(
  container: HTMLElement,
  target: ScrollAnchorTarget,
  expectedScrollTop: number,
  tolerancePx: number,
): boolean {
  if (Math.abs(container.scrollTop - expectedScrollTop) <= tolerancePx) return true;
  const alignedTop = computeAnchorScrollTop(container, target);
  return Math.abs(container.scrollTop - alignedTop) <= tolerancePx;
}

export function startAnchorStabilization({
  container,
  target,
  windowMs = DEFAULT_SETTLE_WINDOW_MS,
  tolerancePx = DEFAULT_DRIFT_TOLERANCE_PX,
  onAdjust,
}: StabilizerOptions): () => void {
  if (!target.anchorId || windowMs <= 0) return () => {};

  let stopped = false;
  let rafId: number | null = null;
  let expectedScrollTop = container.scrollTop;

  const reconcile = () => {
    rafId = null;
    if (stopped || !container.isConnected) return stop();
    if (!findNavigationAnchor(container, target.anchorId)) return stop();
    const nextTop = computeAdjustedScrollTop(container, target, tolerancePx);
    if (nextTop === null) return;
    container.scrollTop = nextTop;
    expectedScrollTop = container.scrollTop;
    onAdjust?.(expectedScrollTop);
  };

  const scheduleReconcile = () => {
    if (stopped || rafId !== null) return;
    rafId = window.requestAnimationFrame(reconcile);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (USER_SCROLL_KEYS.has(event.key)) stop();
  };

  const onScroll = () => {
    if (isExpectedOrAnchoredScroll(container, target, expectedScrollTop, tolerancePx)) {
      expectedScrollTop = container.scrollTop;
      return;
    }
    stop();
  };

  const observer = observeLayoutTargets(container, scheduleReconcile);
  const timerId = window.setTimeout(() => stop(), windowMs);
  const detachListeners = attachStabilizerListeners({
    container,
    onLoad: scheduleReconcile,
    onCancel: stop,
    onScroll,
    onKeyDown,
  });

  function stop(): void {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(timerId);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    rafId = null;
    observer?.disconnect();
    detachListeners();
  }

  return stop;
}
