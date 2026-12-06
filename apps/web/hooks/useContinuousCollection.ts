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

function attachContinuousListeners({
  container,
  sentinel,
  onMarkIntent,
  onTryAdvance,
}: AttachListenersInput): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (isEditableTarget(event.target)) return;
    if (SCROLL_INTENT_KEYS.has(event.key)) onMarkIntent();
  };
  const onScroll = () => {
    if (isNearBottom(container)) onTryAdvance();
  };

  container.addEventListener('wheel', onMarkIntent, { passive: true });
  container.addEventListener('touchmove', onMarkIntent, { passive: true });
  container.addEventListener('pointerdown', onMarkIntent, { passive: true });
  container.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('keydown', onKeyDown);

  const observer = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) onTryAdvance();
        },
        { root: container, rootMargin: `0px 0px ${AUTO_LOAD_MARGIN_PX}px 0px`, threshold: 0 },
      )
    : null;
  observer?.observe(sentinel);

  return () => {
    observer?.disconnect();
    container.removeEventListener('wheel', onMarkIntent);
    container.removeEventListener('touchmove', onMarkIntent);
    container.removeEventListener('pointerdown', onMarkIntent);
    container.removeEventListener('scroll', onScroll);
    window.removeEventListener('keydown', onKeyDown);
  };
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
    if (!enabled || !hasMore) return undefined;
    const container = document.getElementById(SCROLL_CONTAINER_ID);
    const sentinel = sentinelRef.current;
    if (!container || !sentinel) return undefined;

    const onTryAdvance = () => {
      const now = performance.now();
      const allowed = canAutoAdvance({
        container,
        sentinel,
        lastIntentAt: lastIntentAtRef.current,
        lastLoadAt: lastLoadAtRef.current,
        now,
      });
      if (!allowed) return;
      lastLoadAtRef.current = now;
      onLoadMoreRef.current();
    };

    const onMarkIntent = () => {
      lastIntentAtRef.current = performance.now();
    };

    return attachContinuousListeners({ container, sentinel, onMarkIntent, onTryAdvance });
  }, [enabled, hasMore, loadedCount]);

  const scrollToTop = useCallback((reducedMotion: boolean) => {
    const container = document.getElementById(SCROLL_CONTAINER_ID);
    container?.scrollTo?.({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    document.getElementById(MAIN_CONTENT_ID)?.focus({ preventScroll: true });
  }, []);

  return { sentinelRef, scrollToTop };
}
