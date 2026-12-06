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
}

interface AutoAdvanceContext {
  readonly container: HTMLElement;
  readonly sentinel: HTMLElement | null;
  readonly lastIntentAt: number;
  readonly lastLoadAt: number;
  readonly now: number;
}

function canAutoAdvance({
  container,
  sentinel,
  lastIntentAt,
  lastLoadAt,
  now,
}: AutoAdvanceContext): boolean {
  if (container.scrollTop <= 0) return false;
  if (now - lastIntentAt > USER_SCROLL_WINDOW_MS) return false;
  if (now - lastLoadAt < AUTO_LOAD_COOLDOWN_MS) return false;
  if (sentinel && sentinel.contains(document.activeElement)) return false;
  return true;
}

interface AttachListenersInput {
  readonly container: HTMLElement;
  readonly sentinel: HTMLElement;
  readonly onMarkIntent: () => void;
  readonly onTryAdvance: () => void;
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
  onMarkIntent,
  onTryAdvance,
}: AttachListenersInput): () => void {
  let pointerDragging = false;

  const onPointerDown = () => {
    pointerDragging = true;
    onMarkIntent();
  };
  const onPointerEnd = () => {
    pointerDragging = false;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!isEditableTarget(event.target) && SCROLL_INTENT_KEYS.has(event.key)) onMarkIntent();
  };
  const onScroll = () => {
    if (pointerDragging) onMarkIntent();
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

function createAdvanceRunner(
  container: HTMLElement,
  sentinel: HTMLElement,
  refs: AdvanceRefs,
): () => void {
  return () => {
    const now = performance.now();
    const allowed = canAutoAdvance({
      container,
      sentinel,
      lastIntentAt: refs.lastIntentAtRef.current,
      lastLoadAt: refs.lastLoadAtRef.current,
      now,
    });
    if (!allowed) return;
    refs.lastLoadAtRef.current = now;
    refs.onLoadMoreRef.current();
  };
}

function scrollCollectionToTop(reducedMotion: boolean): void {
  const container = document.getElementById(SCROLL_CONTAINER_ID);
  container?.scrollTo?.({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  document.getElementById(MAIN_CONTENT_ID)?.focus({ preventScroll: true });
}

/**
 * Automatically advances local collection batches while the user actively scrolls
 * `#route-scroll-container` via wheel, touch, scrollbar drag, or scroll keys, while
 * keeping keyboard tabbing and explicit Load More fallbacks stable (#472).
 */
export function useContinuousCollection({
  enabled,
  hasMore,
  loadedCount,
  onLoadMore,
}: ContinuousCollectionOptions) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const lastIntentAtRef = useRef(0);
  const lastLoadAtRef = useRef(0);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const container = enabled && hasMore ? document.getElementById(SCROLL_CONTAINER_ID) : null;
    const sentinel = sentinelRef.current;
    if (!container || !sentinel) return undefined;

    const onTryAdvance = createAdvanceRunner(container, sentinel, {
      onLoadMoreRef,
      lastIntentAtRef,
      lastLoadAtRef,
    });
    const onMarkIntent = () => {
      lastIntentAtRef.current = performance.now();
    };
    return attachContinuousListeners({ container, sentinel, onMarkIntent, onTryAdvance });
  }, [enabled, hasMore, loadedCount]);

  const scrollToTop = useCallback((reducedMotion: boolean) => {
    scrollCollectionToTop(reducedMotion);
  }, []);

  return { sentinelRef, scrollToTop };
}
