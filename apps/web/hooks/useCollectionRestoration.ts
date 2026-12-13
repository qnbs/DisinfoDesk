import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import type { MediaItem, MediaType, SortOption } from '@/types';
import { computeAnchorScrollTop, layoutTop, startAnchorStabilization } from '@/utils/scrollAnchorStabilizer';

export type CollectionRoute = 'archive' | 'authors' | 'media' | 'analyses';
export type ArchiveViewMode = 'GRID' | 'LIST' | 'COMPACT';
export type AuthorViewMode = 'GRID' | 'LIST' | 'NETWORK';
export type AuthorCategoryKey = 'ALL' | 'COSMIC' | 'SYSTEM' | 'HISTORY' | 'ESOTERIC';
export type MediaViewMode = 'GRID' | 'ANALYTICS';
export type MediaVerdictFilter = NonNullable<MediaItem['factCheckVerdict']> | 'ALL';
export type AnalysesFilterType = 'all' | 'theory' | 'media';
export type AnalysesSortField = 'timestamp' | 'title';
export type AnalysesSortDir = 'asc' | 'desc';

export interface ArchiveCollectionState {
  isFilterOpen: boolean;
  viewMode: ArchiveViewMode;
  visibleCount: number;
  localSearch: string;
  filterSearch: string;
  filterCategories: string[];
  filterDanger: string[];
  filterTag: string | null;
  sortOption: SortOption;
}

export interface AuthorCollectionState {
  searchTerm: string;
  viewMode: AuthorViewMode;
  activeCategory: AuthorCategoryKey;
  visibleCount: number;
}

export interface MediaCollectionState {
  viewMode: MediaViewMode;
  filter: MediaType | 'ALL';
  verdictFilter: MediaVerdictFilter;
  authorFilter: string;
  theoryTagFilter: string;
  searchTerm: string;
  appliedSearch: string;
  visibleCount: number;
  importedMedia: MediaItem[];
}

export interface AnalysesCollectionState {
  searchQuery: string;
  filterType: AnalysesFilterType;
  sortField: AnalysesSortField;
  sortDir: AnalysesSortDir;
  visibleCount: number;
}

interface CollectionPosition {
  scrollTop: number;
  anchorId: string | null;
  anchorOffset: number | null;
  focusKey: string | null;
}

interface CollectionSnapshotBase extends CollectionPosition {
  entryKey: string;
  identity: string;
}

export type CollectionSnapshot =
  | (CollectionSnapshotBase & { route: 'archive'; state: ArchiveCollectionState })
  | (CollectionSnapshotBase & { route: 'authors'; state: AuthorCollectionState })
  | (CollectionSnapshotBase & { route: 'media'; state: MediaCollectionState })
  | (CollectionSnapshotBase & { route: 'analyses'; state: AnalysesCollectionState });

type CollectionRegistration =
  | { route: 'archive'; state: ArchiveCollectionState; ready: boolean }
  | { route: 'authors'; state: AuthorCollectionState; ready: boolean }
  | { route: 'media'; state: MediaCollectionState; ready: boolean }
  | { route: 'analyses'; state: AnalysesCollectionState; ready: boolean };

export interface CollectionReturnLocation {
  route: CollectionRoute;
  entryKey: string;
  identity: string;
}

export interface CollectionReturnState {
  disinfoDeskCollectionReturn: CollectionReturnLocation;
}

const ROUTE_PATHS: Readonly<Record<CollectionRoute, string>> = {
  archive: '/archive',
  authors: '/authors',
  media: '/media',
  analyses: '/analyses',
};

const MAX_SNAPSHOTS = 16;
/** Browser-session state only; a full reload or data reset clears this bounded cache. */
const snapshots = new Map<string, CollectionSnapshot>();

export function clearCollectionSnapshots(): void {
  snapshots.clear();
}

export function getCollectionSnapshot(
  route: CollectionRoute,
  entryKey: string,
  identity: string,
): CollectionSnapshot | undefined {
  const snapshot = snapshots.get(entryKey);
  return snapshot?.route === route && snapshot.identity === identity ? snapshot : undefined;
}

export function hasCollectionSnapshot(entryKey: string, identity: string): boolean {
  return snapshots.get(entryKey)?.identity === identity;
}

export function createCollectionReturnState(
  route: CollectionRoute,
  entryKey: string,
  identity: string,
): CollectionReturnState {
  return { disinfoDeskCollectionReturn: { route, entryKey, identity } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function isCollectionRoute(value: unknown): value is CollectionRoute {
  return value === 'archive' || value === 'authors' || value === 'media' || value === 'analyses';
}

function isCollectionIdentity(route: CollectionRoute, identity: string): boolean {
  const expectedPath = ROUTE_PATHS[route];
  return [expectedPath, `${expectedPath}/`].some(
    (path) => identity === path || identity.startsWith(`${path}?`),
  );
}

export function getCollectionReturnLocation(state: unknown): CollectionReturnLocation | undefined {
  if (!isRecord(state)) return undefined;
  const value = state.disinfoDeskCollectionReturn;
  if (!isRecord(value) || !isCollectionRoute(value.route)) return undefined;
  if (typeof value.entryKey !== 'string' || typeof value.identity !== 'string') return undefined;
  if (!isCollectionIdentity(value.route, value.identity)) return undefined;
  return { route: value.route, entryKey: value.entryKey, identity: value.identity };
}

export interface ResolvedCollectionReturn {
  readonly target: string;
  readonly preserveState: boolean;
  readonly isAnalysesReturn: boolean;
}

export function resolveCollectionReturn(
  locationState: unknown,
  primaryRoute: 'archive' | 'media',
): ResolvedCollectionReturn {
  const returnLocation = getCollectionReturnLocation(locationState);
  const route = returnLocation?.route;
  if (route !== primaryRoute && route !== 'analyses') {
    return { target: ROUTE_PATHS[primaryRoute], preserveState: false, isAnalysesReturn: false };
  }
  const target = returnLocation?.identity ?? ROUTE_PATHS[route];
  const preserveState = Boolean(
    returnLocation?.entryKey && hasCollectionSnapshot(returnLocation.entryKey, target),
  );
  return { target, preserveState, isAnalysesReturn: route === 'analyses' };
}

function getRouteScrollContainer(): HTMLElement | null {
  return document.getElementById('route-scroll-container');
}

function capturePosition(container: HTMLElement): CollectionPosition {
  const anchor = Array.from(container.querySelectorAll<HTMLElement>('[data-navigation-anchor]')).find((item) => {
    const top = layoutTop(item) - layoutTop(container) - container.clientTop;
    return top + item.offsetHeight > container.scrollTop && top < container.scrollTop + container.clientHeight;
  });
  const activeElement = document.activeElement;

  return {
    scrollTop: container.scrollTop,
    anchorId: anchor?.dataset.navigationAnchor ?? null,
    anchorOffset: anchor
      ? layoutTop(anchor) - layoutTop(container) - container.clientTop - container.scrollTop
      : null,
    focusKey: activeElement instanceof HTMLElement && container.contains(activeElement)
      ? activeElement.dataset.navigationFocusKey ?? null
      : null,
  };
}

function saveSnapshot(snapshot: CollectionSnapshot): void {
  snapshots.delete(snapshot.entryKey);
  snapshots.set(snapshot.entryKey, snapshot);
  while (snapshots.size > MAX_SNAPSHOTS) {
    const oldest = snapshots.keys().next();
    if (oldest.done) break;
    snapshots.delete(oldest.value);
  }
}

function saveRegistrationSnapshot(
  registration: CollectionRegistration,
  entryKey: string,
  identity: string,
  position: CollectionPosition,
): void {
  switch (registration.route) {
    case 'archive':
      saveSnapshot({ route: 'archive', entryKey, identity, state: registration.state, ...position });
      break;
    case 'authors':
      saveSnapshot({ route: 'authors', entryKey, identity, state: registration.state, ...position });
      break;
    case 'media':
      saveSnapshot({ route: 'media', entryKey, identity, state: registration.state, ...position });
      break;
    case 'analyses':
      saveSnapshot({ route: 'analyses', entryKey, identity, state: registration.state, ...position });
      break;
  }
}

function buildAnchorTarget(snapshot: CollectionSnapshot) {
  if (!snapshot.anchorId || snapshot.anchorOffset === null) return null;
  return {
    anchorId: snapshot.anchorId,
    anchorOffset: snapshot.anchorOffset,
    fallbackScrollTop: snapshot.scrollTop,
  };
}

function restorePosition(container: HTMLElement, snapshot: CollectionSnapshot): () => void {
  const target = buildAnchorTarget(snapshot);
  const scrollTop = target ? computeAnchorScrollTop(container, target) : Math.max(0, snapshot.scrollTop);
  container.scrollTop = scrollTop;

  if (snapshot.focusKey) {
    const focusTarget = Array.from(container.querySelectorAll<HTMLElement>('[data-navigation-focus-key]'))
      .find((item) => item.dataset.navigationFocusKey === snapshot.focusKey);
    focusTarget?.focus({ preventScroll: true });
  }

  return target ? startAnchorStabilization({ container, target }) : () => {};
}

interface CaptureGuard {
  leavingEntry: boolean;
  navigationType: ReturnType<typeof useNavigationType>;
  snapshot: CollectionSnapshot | undefined;
  restoredEntry: string | null;
  entryToken: string;
}

function shouldSkipCapture({
  leavingEntry,
  navigationType,
  snapshot,
  restoredEntry,
  entryToken,
}: CaptureGuard): boolean {
  return leavingEntry || (navigationType === 'POP' && snapshot !== undefined && restoredEntry !== entryToken);
}

interface CollectionCaptureOptions {
  registration: CollectionRegistration;
  entryKey: string;
  identity: string;
  navigationType: ReturnType<typeof useNavigationType>;
  snapshot: CollectionSnapshot | undefined;
  entryToken: string;
  restoredEntry: string | null;
}

function useCollectionCapture({
  registration,
  entryKey,
  identity,
  navigationType,
  snapshot,
  entryToken,
  restoredEntry,
}: CollectionCaptureOptions) {
  const registrationRef = useRef(registration);
  const leavingEntry = useRef(false);
  useLayoutEffect(() => {
    registrationRef.current = registration;
  }, [registration]);

  const capture = useCallback(() => {
    if (shouldSkipCapture({
      leavingEntry: leavingEntry.current,
      navigationType,
      snapshot,
      restoredEntry,
      entryToken,
    })) return;
    const container = getRouteScrollContainer();
    if (!container) return;
    saveRegistrationSnapshot(registrationRef.current, entryKey, identity, capturePosition(container));
  }, [entryKey, entryToken, identity, navigationType, restoredEntry, snapshot]);

  const captureForNavigation = useCallback(() => {
    capture();
    leavingEntry.current = true;
  }, [capture]);

  useLayoutEffect(() => {
    const container = getRouteScrollContainer();
    if (!container) return;

    container.addEventListener('scroll', capture, { passive: true });
    capture();
    return () => {
      container.removeEventListener('scroll', capture);
    };
  }, [capture]);

  useEffect(() => {
    capture();
  }, [capture, registration.state]);

  return { capture, captureForNavigation };
}

interface PositionRestorationOptions {
  navigationType: ReturnType<typeof useNavigationType>;
  snapshot: CollectionSnapshot | undefined;
  ready: boolean;
  explicitReturn: boolean;
  entryToken: string;
  restoredEntry: string | null;
  restore: () => void;
}

type PositionRestorationGuard = Omit<PositionRestorationOptions, 'restore'>;

function canRestorePosition({
  navigationType,
  snapshot,
  ready,
  explicitReturn,
  entryToken,
  restoredEntry,
}: PositionRestorationGuard): boolean {
  return (navigationType === 'POP' || explicitReturn)
    && snapshot !== undefined
    && ready
    && restoredEntry !== entryToken;
}

function useCollectionPositionRestoration(options: PositionRestorationOptions): void {
  const { entryToken, explicitReturn, navigationType, ready, restore, snapshot, restoredEntry } = options;
  useLayoutEffect(() => {
    if (!canRestorePosition({ entryToken, explicitReturn, navigationType, ready, snapshot, restoredEntry })) return;
    restore();
  }, [entryToken, explicitReturn, navigationType, ready, restoredEntry, restore, snapshot]);
}

export function useCollectionRestoration(registration: CollectionRegistration) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const identity = `${location.pathname}${location.search}`;
  const returnLocation = getCollectionReturnLocation(location.state);
  const explicitReturn = returnLocation?.route === registration.route && returnLocation.identity === identity;
  const entryToken = `${registration.route}:${location.key}:${identity}`;
  const snapshot = navigationType === 'POP'
    ? getCollectionSnapshot(registration.route, location.key, identity)
    : explicitReturn && returnLocation
      ? getCollectionSnapshot(registration.route, returnLocation.entryKey, identity)
      : undefined;
  const [restoredEntry, setRestoredEntry] = useState<string | null>(null);
  const stabilizerStopRef = useRef<(() => void) | null>(null);
  const stopStabilizer = useCallback(() => {
    stabilizerStopRef.current?.();
    stabilizerStopRef.current = null;
  }, []);

  useLayoutEffect(() => {
    return () => {
      stopStabilizer();
    };
  }, [entryToken, stopStabilizer]);

  const { captureForNavigation } = useCollectionCapture({
    registration,
    entryKey: location.key,
    identity,
    navigationType,
    snapshot,
    entryToken,
    restoredEntry,
  });
  const capture = useCallback(() => {
    stopStabilizer();
    captureForNavigation();
  }, [captureForNavigation, stopStabilizer]);
  const restore = useCallback(() => {
    const container = getRouteScrollContainer();
    if (!container || !snapshot) return;
    stopStabilizer();
    setRestoredEntry(entryToken);
    stabilizerStopRef.current = restorePosition(container, snapshot);
  }, [entryToken, setRestoredEntry, snapshot, stopStabilizer]);
  useCollectionPositionRestoration({
    navigationType,
    snapshot,
    ready: registration.ready,
    explicitReturn,
    entryToken,
    restoredEntry,
    restore,
  });

  const returnState = useMemo(
    () => createCollectionReturnState(registration.route, location.key, identity),
    [identity, location.key, registration.route],
  );

  return { capture, entryToken, returnState };
}
