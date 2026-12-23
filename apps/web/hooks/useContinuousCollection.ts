import { useCallback, useEffect, useRef } from 'react';

const SCROLL_CONTAINER_ID = 'route-scroll-container';
const MAIN_CONTENT_ID = 'main-content';
const AUTO_LOAD_MARGIN_PX = 320;
const USER_SCROLL_WINDOW_MS = 800;
const AUTO_LOAD_COOLDOWN_MS = 220;

const SCROLL_INTENT_KEYS = new Set([
  'PageDown',
  'PageUp',
  'ArrowDown',
  'ArrowUp',
  'End',
  ' ',
]);

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return EDITABLE_TAGS.has(target.tagName) || target.isContentEditable;
}

function isNearBottom(container: HTMLElement): boolean {
  const remaining = container.scrollHeight - (container.scrollTop + container.clientHeight);
  return remaining <= AUTO_LOAD_MARGIN_PX;
}

export interface ContinuousCollectionOptions {
  readonly enabled: boolean;
  readonly hasMore: boolean;
  readonly loadedCount: number;
  readonly onLoadMore: () => void;
  readonly scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

interface AutoAdvanceContext {
  readonly container: HTMLElement;
  readonly sentinel: HTMLElement | null;
  readonly lastIntentAt: number;
  readonly lastLoadAt: number;
  readonly now: number;
}

type AdvanceDecision = 'allow' | 'cooldown' | 'block';

function decideAutoAdvance({
  container,
  sentinel,
  lastIntentAt,
  lastLoadAt,
  now,
}: AutoAdvanceContext): AdvanceDecision {
  if (container.scrollTop <= 0) return 'block';
  if (now - lastIntentAt > USER_SCROLL_WINDOW_MS) return 'block';
  if (sentinel && sentinel.contains(document.activeElement)) return 'block';
  if (now - lastLoadAt < AUTO_LOAD_COOLDOWN_MS) return 'cooldown';
  return 'allow';
}

interface AttachListenersInput {
  readonly container: HTMLElement;
  readonly sentinel: HTMLElement;
  readonly pointerDraggingRef: React.RefObject<boolean>;
  readonly onMarkIntent: () => void;
  readonly onDropIntent: () => void;
  readonly onTryAdvance: () => void;
  readonly onCancelRetry: () => void;
}

function createSentinelObserver(
  container: HTMLElement,
  sentinel: HTMLElement,
  onTryAdvance: () => void,
): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onTryAdvance();
    },
    { root: container, rootMargin: `0px 0px ${AUTO_LOAD_MARGIN_PX}px 0px`, threshold: 0 },
  );
  observer.observe(sentinel);
  return observer;
}

function attachContinuousListeners({
  container,
  sentinel,
  pointerDraggingRef,
  onMarkIntent,
  onDropIntent,
  onTryAdvance,
  onCancelRetry,
}: AttachListenersInput): () => void {
  const onPointerDown = ({ target }: PointerEvent) => {
    // Whoever presses "Load more" asks for one batch. Counted as scrolling, it could load a second one.
    if (target instanceof Node && sentinel.contains(target)) {
      // A drag whose end was never reported must not count as scrolling either.
      pointerDraggingRef.current = false;
      onDropIntent();
      return;
    }
    pointerDraggingRef.current = true;
    onMarkIntent();
  };
  const onPointerEnd = () => {
    pointerDraggingRef.current = false;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!isEditableTarget(event.target) && SCROLL_INTENT_KEYS.has(event.key)) onMarkIntent();
  };
  const onScroll = () => {
    if (pointerDraggingRef.current) onMarkIntent();
    if (isNearBottom(container)) onTryAdvance();
  };

  container.addEventListener('wheel', onMarkIntent, { passive: true });
  container.addEventListener('touchmove', onMarkIntent, { passive: true });
  container.addEventListener('pointerdown', onPointerDown, { passive: true });
  container.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  window.addEventListener('keydown', onKeyDown);

  const observer = createSentinelObserver(container, sentinel, onTryAdvance);

  return () => {
    onCancelRetry();
    observer?.disconnect();
    container.removeEventListener('wheel', onMarkIntent);
    container.removeEventListener('touchmove', onMarkIntent);
    container.removeEventListener('pointerdown', onPointerDown);
    container.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerEnd);
    window.removeEventListener('keydown', onKeyDown);
  };
}

interface AdvanceRefs {
  readonly onLoadMoreRef: React.RefObject<() => void>;
  readonly lastIntentAtRef: React.RefObject<number>;
  readonly lastLoadAtRef: React.RefObject<number>;
}

function createAdvanceController(
  container: HTMLElement,
  sentinel: HTMLElement,
  refs: AdvanceRefs,
): { tryAdvance: () => void; cancelRetry: () => void } {
  let retryTimer: number | null = null;

  const cancelRetry = () => {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const tryAdvance = () => {
    const now = performance.now();
    const decision = decideAutoAdvance({
      container,
      sentinel,
      lastIntentAt: refs.lastIntentAtRef.current,
      lastLoadAt: refs.lastLoadAtRef.current,
      now,
    });
    if (decision === 'allow') {
      cancelRetry();
      refs.lastLoadAtRef.current = now;
      refs.onLoadMoreRef.current();
      return;
    }
    if (decision === 'cooldown' && retryTimer === null) {
      const remaining = Math.max(1, AUTO_LOAD_COOLDOWN_MS - (now - refs.lastLoadAtRef.current));
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        if (isNearBottom(container)) tryAdvance();
      }, remaining);
    }
  };

  return { tryAdvance, cancelRetry };
}

function isOverflowing(element: HTMLElement): boolean {
  return element.scrollHeight > element.clientHeight + 1;
}

function resolveScrollContainer(
  scrollContainerRef?: React.RefObject<HTMLElement | null>,
): { container: HTMLElement | null; isCustom: boolean } {
  const custom = scrollContainerRef?.current ?? null;
  const routeContainer = document.getElementById(SCROLL_CONTAINER_ID);
  if (custom && (isOverflowing(custom) || !routeContainer || !isOverflowing(routeContainer))) {
    return { container: custom, isCustom: true };
  }
  return { container: routeContainer, isCustom: false };
}

function scrollCollectionToTop(
  reducedMotion: boolean,
  scrollContainerRef?: React.RefObject<HTMLElement | null>,
): void {
  const { container, isCustom } = resolveScrollContainer(scrollContainerRef);
  container?.scrollTo?.({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  const focusTarget = isCustom && container?.hasAttribute('tabindex')
    ? container
    : document.getElementById(MAIN_CONTENT_ID);
  focusTarget?.focus({ preventScroll: true });
}

/**
 * Automatically advances local collection batches while the user actively scrolls
 * `#route-scroll-container` (or an explicit `scrollContainerRef`) via wheel, touch,
 * scrollbar drag, or scroll keys, while keeping keyboard tabbing and explicit Load More
 * fallbacks stable (#472).
 */
export function useContinuousCollection({
  enabled,
  hasMore,
  loadedCount,
  onLoadMore,
  scrollContainerRef,
}: ContinuousCollectionOptions) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const lastIntentAtRef = useRef(Number.NEGATIVE_INFINITY);
  const lastLoadAtRef = useRef(Number.NEGATIVE_INFINITY);
  const pointerDraggingRef = useRef(false);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const container = enabled && hasMore ? resolveScrollContainer(scrollContainerRef).container : null;
    const sentinel = sentinelRef.current;
    if (!container || !sentinel) return undefined;

    const { tryAdvance, cancelRetry } = createAdvanceController(container, sentinel, {
      onLoadMoreRef,
      lastIntentAtRef,
      lastLoadAtRef,
    });
    const onMarkIntent = () => {
      lastIntentAtRef.current = performance.now();
    };
    return attachContinuousListeners({
      container,
      sentinel,
      pointerDraggingRef,
      onMarkIntent,
      onDropIntent: () => {
        lastIntentAtRef.current = Number.NEGATIVE_INFINITY;
        cancelRetry();
      },
      onTryAdvance: tryAdvance,
      onCancelRetry: cancelRetry,
    });
  }, [enabled, hasMore, loadedCount, scrollContainerRef]);

  const scrollToTop = useCallback((reducedMotion: boolean) => {
    pointerDraggingRef.current = false;
    lastIntentAtRef.current = Number.NEGATIVE_INFINITY;
    scrollCollectionToTop(reducedMotion, scrollContainerRef);
  }, [scrollContainerRef]);

  return { sentinelRef, scrollToTop };
}
