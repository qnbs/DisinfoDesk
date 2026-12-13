import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useAppDispatch } from '@/store/hooks';
import { restoreFilterState } from '@/store/slices/theoriesSlice';
import type { MediaType, SortOption } from '@/types';
import {
  getCollectionReturnLocation,
  getCollectionSnapshot,
  useCollectionRestoration,
  type ArchiveCollectionState,
  type ArchiveViewMode,
  type AuthorCollectionState,
  type AuthorCategoryKey,
  type AuthorViewMode,
  type CollectionRoute,
  type CollectionSnapshot,
  type MediaCollectionState,
  type MediaVerdictFilter,
  type MediaViewMode,
} from './useCollectionRestoration';

interface ArchiveCollectionFilters {
  filterSearch: string;
  filterCategories: string[];
  filterDanger: string[];
  filterTag: string | null;
  sortOption: SortOption;
  theoryCount: number;
}

interface EntryValue<T> {
  entryToken: string;
  value: T;
}

function getEntryValue<T>(stored: EntryValue<T>, entryToken: string, fallbackValue: T): T {
  return stored.entryToken === entryToken ? stored.value : fallbackValue;
}

function resolveStateAction<T>(action: SetStateAction<T>, currentValue: T): T {
  return typeof action === 'function'
    ? (action as (previous: T) => T)(currentValue)
    : action;
}

interface RestoredValueOptions<State, Key extends keyof State> {
  state: State | undefined;
  shouldRestore: boolean;
  key: Key;
}

export function getRestoredValue<State, Key extends keyof State>({
  state,
  shouldRestore,
  key,
}: RestoredValueOptions<State, Key>): State[Key] | undefined {
  if (!shouldRestore || !state) return undefined;
  return state[key];
}

export function useEntryState<T>(
  entryToken: string,
  restoredValue: T | undefined,
  defaultValue: T,
  shouldRestoreState: boolean,
): [T, Dispatch<SetStateAction<T>>] {
  const fallbackValue = shouldRestoreState ? restoredValue ?? defaultValue : defaultValue;
  const [stored, setStored] = useState(() => ({ entryToken, value: fallbackValue }));
  if (stored.entryToken !== entryToken) {
    setStored({ entryToken, value: fallbackValue });
  }
  const value = getEntryValue(stored, entryToken, fallbackValue);

  const setValue = useCallback<Dispatch<SetStateAction<T>>>((action) => {
    setStored((current) => {
      return {
        entryToken,
        value: resolveStateAction(action, getEntryValue(current, entryToken, fallbackValue)),
      };
    });
  }, [entryToken, fallbackValue]);

  return [value, setValue];
}

function getArchiveFilterSignature(
  filters: Pick<ArchiveCollectionState, 'filterSearch' | 'filterCategories' | 'filterDanger' | 'filterTag' | 'sortOption'>,
): string {
  return JSON.stringify([
    filters.filterSearch,
    filters.filterCategories,
    filters.filterDanger,
    filters.filterTag,
    filters.sortOption,
  ]);
}

type FilterHydrationStatus = 'pending' | 'complete';

interface FilterHydration {
  entryToken: string;
  status: FilterHydrationStatus;
}

interface FilterHydrationOptions {
  entryToken: string;
  restorationNeeded: boolean;
}

function createFilterHydration({ entryToken, restorationNeeded }: FilterHydrationOptions): FilterHydration {
  return { entryToken, status: restorationNeeded ? 'pending' : 'complete' };
}

interface ArchiveFilterRestorationOptions {
  shouldRestoreState: boolean;
  restoredState: ArchiveCollectionState | undefined;
  currentFilterSignature: string;
  restoredFilterSignature: string;
}

function isArchiveFilterRestorationNeeded({
  shouldRestoreState,
  restoredState,
  currentFilterSignature,
  restoredFilterSignature,
}: ArchiveFilterRestorationOptions): boolean {
  if (!shouldRestoreState || !restoredState) return false;
  return currentFilterSignature !== restoredFilterSignature;
}

interface FilterHydrationStatusOptions extends FilterHydrationOptions {
  hydration: FilterHydration;
}

function getFilterHydrationStatus({
  hydration,
  entryToken,
  restorationNeeded,
}: FilterHydrationStatusOptions): FilterHydrationStatus {
  if (hydration.entryToken === entryToken) return hydration.status;
  return createFilterHydration({ entryToken, restorationNeeded }).status;
}

interface FilterHydrationCompletionOptions {
  status: FilterHydrationStatus;
  currentFilterSignature: string;
  restoredFilterSignature: string;
}

function shouldCompleteFilterHydration({
  status,
  currentFilterSignature,
  restoredFilterSignature,
}: FilterHydrationCompletionOptions): boolean {
  return status === 'pending' && currentFilterSignature === restoredFilterSignature;
}

interface RestoreArchiveFiltersOptions {
  dispatch: ReturnType<typeof useAppDispatch>;
  restoredState: ArchiveCollectionState | undefined;
  status: FilterHydrationStatus;
}

function restoreArchiveFilters({ dispatch, restoredState, status }: RestoreArchiveFiltersOptions): void {
  if (status !== 'pending' || !restoredState) return;
  dispatch(restoreFilterState({
    filterSearch: restoredState.filterSearch,
    filterCategories: restoredState.filterCategories,
    filterDanger: restoredState.filterDanger,
    filterTag: restoredState.filterTag,
    sortOption: restoredState.sortOption,
  }));
}

export function useCollectionEntrySnapshot(route: CollectionRoute): {
  navigationType: ReturnType<typeof useNavigationType>;
  snapshot: CollectionSnapshot | undefined;
  entryToken: string;
  shouldRestoreState: boolean;
} {
  const location = useLocation();
  const navigationType = useNavigationType();
  const identity = `${location.pathname}${location.search}`;
  const returnLocation = getCollectionReturnLocation(location.state);
  const explicitReturn = returnLocation?.route === route && returnLocation.identity === identity;
  const snapshot = navigationType === 'POP'
    ? getCollectionSnapshot(route, location.key, identity)
    : explicitReturn && returnLocation
      ? getCollectionSnapshot(route, returnLocation.entryKey, identity)
      : undefined;

  return {
    navigationType,
    snapshot,
    entryToken: `${route}:${location.key}:${identity}`,
    shouldRestoreState: navigationType === 'POP' || explicitReturn,
  };
}

function useArchiveUiState(
  restoredState: ArchiveCollectionState | undefined,
  filterSearch: string,
  entryToken: string,
  shouldRestoreState: boolean,
) {
  const [isFilterOpen, setIsFilterOpen] = useEntryState(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'isFilterOpen' }),
    false,
    shouldRestoreState,
  );
  const [viewMode, setViewMode] = useEntryState<ArchiveViewMode>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'viewMode' }),
    'GRID',
    shouldRestoreState,
  );
  const [visibleCount, setVisibleCount] = useEntryState(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'visibleCount' }),
    12,
    shouldRestoreState,
  );
  const [localSearch, setLocalSearch] = useEntryState(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'localSearch' }),
    filterSearch,
    shouldRestoreState,
  );

  return {
    isFilterOpen,
    setIsFilterOpen,
    viewMode,
    setViewMode,
    visibleCount,
    setVisibleCount,
    localSearch,
    setLocalSearch,
  };
}

function useArchiveFilterRestoration(
  filters: ArchiveCollectionFilters,
  restoredState: ArchiveCollectionState | undefined,
  entryToken: string,
  shouldRestoreState: boolean,
) {
  const dispatch = useAppDispatch();
  const currentFilterSignature = getArchiveFilterSignature(filters);
  const restoredFilterSignature = restoredState ? getArchiveFilterSignature(restoredState) : currentFilterSignature;
  const restorationNeeded = isArchiveFilterRestorationNeeded({
    shouldRestoreState,
    restoredState,
    currentFilterSignature,
    restoredFilterSignature,
  });
  const [hydration, setHydration] = useState(() => ({
    ...createFilterHydration({ entryToken, restorationNeeded }),
  }));
  if (hydration.entryToken !== entryToken) {
    setHydration(createFilterHydration({ entryToken, restorationNeeded }));
  }
  const hydrationStatus = getFilterHydrationStatus({ hydration, entryToken, restorationNeeded });
  if (shouldCompleteFilterHydration({
    status: hydrationStatus,
    currentFilterSignature,
    restoredFilterSignature,
  })) {
    setHydration(createFilterHydration({ entryToken, restorationNeeded: false }));
  }
  const filtersRestored = !restorationNeeded || hydrationStatus === 'complete';

  useLayoutEffect(() => {
    restoreArchiveFilters({ dispatch, restoredState, status: hydrationStatus });
  }, [dispatch, entryToken, hydrationStatus, restoredState]);

  return { filtersRestored, restoredFilterSignature };
}

export function useArchiveCollectionViewState(filters: ArchiveCollectionFilters) {
  const { entryToken, shouldRestoreState, snapshot } = useCollectionEntrySnapshot('archive');
  const restoredState = snapshot?.route === 'archive' ? snapshot.state : undefined;
  const { filterSearch, filterCategories, filterDanger, filterTag, sortOption, theoryCount } = filters;
  const uiState = useArchiveUiState(restoredState, filterSearch, entryToken, shouldRestoreState);
  const { filtersRestored, restoredFilterSignature } = useArchiveFilterRestoration(
    filters,
    restoredState,
    entryToken,
    shouldRestoreState,
  );

  const collectionState = useMemo<ArchiveCollectionState>(
    () => ({
      isFilterOpen: uiState.isFilterOpen,
      viewMode: uiState.viewMode,
      visibleCount: uiState.visibleCount,
      localSearch: uiState.localSearch,
      filterSearch: uiState.localSearch,
      filterCategories: [...filterCategories],
      filterDanger: [...filterDanger],
      filterTag,
      sortOption,
    }),
    [
      filterCategories,
      filterDanger,
      filterTag,
      sortOption,
      uiState.isFilterOpen,
      uiState.localSearch,
      uiState.viewMode,
      uiState.visibleCount,
    ],
  );
  const collection = useCollectionRestoration({
    route: 'archive',
    state: collectionState,
    ready: theoryCount > 0 && filtersRestored,
  });

  return {
    ...uiState,
    entryToken,
    collection,
    hasRestoredState: restoredState !== undefined,
    filtersRestored,
    restoredFilterSignature,
  };
}

interface FilteredVisibleCountResetOptions {
  filterSignature: string;
  restoredFilterSignature: string | null;
  entryToken: string;
  setVisibleCount: Dispatch<SetStateAction<number>>;
}

export function useFilteredVisibleCountReset({
  filterSignature,
  restoredFilterSignature,
  entryToken,
  setVisibleCount,
}: FilteredVisibleCountResetOptions): void {
  const previousFilterSignature = useRef(filterSignature);
  const previousEntryToken = useRef(entryToken);
  const pendingRestoredFilterSignature = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (previousEntryToken.current === entryToken) return;
    previousEntryToken.current = entryToken;
    pendingRestoredFilterSignature.current = restoredFilterSignature;
    if (!pendingRestoredFilterSignature.current) previousFilterSignature.current = filterSignature;
  }, [entryToken, filterSignature, restoredFilterSignature]);

  useEffect(() => {
    if (pendingRestoredFilterSignature.current !== null) {
      if (pendingRestoredFilterSignature.current !== filterSignature) return;
      previousFilterSignature.current = filterSignature;
      pendingRestoredFilterSignature.current = null;
      return;
    }
    if (previousFilterSignature.current === filterSignature) return;
    previousFilterSignature.current = filterSignature;
    const timer = window.setTimeout(() => setVisibleCount(12), 0);
    return () => window.clearTimeout(timer);
  }, [filterSignature, setVisibleCount]);
}

interface AuthorVisibleCountResetOptions {
  search: string;
  category: AuthorCategoryKey;
  setVisibleCount: Dispatch<SetStateAction<number>>;
  entryToken: string;
  restoredState: AuthorCollectionState | undefined;
}

export function useAuthorVisibleCountReset({
  search,
  category,
  setVisibleCount,
  entryToken,
  restoredState,
}: AuthorVisibleCountResetOptions): void {
  useFilteredVisibleCountReset({
    filterSignature: `${search}\u0000${category}`,
    restoredFilterSignature: restoredState
      ? `${restoredState.searchTerm}\u0000${restoredState.activeCategory}`
      : null,
    entryToken,
    setVisibleCount,
  });
}

export function useAuthorCollectionViewState(authorCount: number) {
  const { entryToken, shouldRestoreState, snapshot } = useCollectionEntrySnapshot('authors');
  const restoredState = snapshot?.route === 'authors' ? snapshot.state : undefined;

  const [searchTerm, setSearchTerm] = useEntryState(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'searchTerm' }),
    '',
    shouldRestoreState,
  );
  const [viewMode, setViewMode] = useEntryState<AuthorViewMode>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'viewMode' }),
    'GRID',
    shouldRestoreState,
  );
  const [activeCategory, setActiveCategory] = useEntryState<AuthorCategoryKey>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'activeCategory' }),
    'ALL',
    shouldRestoreState,
  );
  const [visibleCount, setVisibleCount] = useEntryState(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'visibleCount' }),
    12,
    shouldRestoreState,
  );
  const [debouncedSearch, setDebouncedSearch] = useEntryState(
    entryToken,
    searchTerm,
    searchTerm,
    shouldRestoreState,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => window.clearTimeout(timer);
  }, [entryToken, searchTerm, setDebouncedSearch]);

  const collectionState = useMemo<AuthorCollectionState>(
    () => ({ searchTerm, viewMode, activeCategory, visibleCount }),
    [activeCategory, searchTerm, viewMode, visibleCount],
  );
  const collection = useCollectionRestoration({
    route: 'authors',
    state: collectionState,
    ready: authorCount > 0 && debouncedSearch === searchTerm,
  });

  return {
    searchTerm,
    setSearchTerm,
    debouncedSearch,
    viewMode,
    setViewMode,
    activeCategory,
    setActiveCategory,
    visibleCount,
    setVisibleCount,
    entryToken,
    restoredState,
    collection,
  };
}

function getMediaFilterSignature(
  filters: Pick<MediaCollectionState, 'filter' | 'verdictFilter' | 'authorFilter' | 'theoryTagFilter' | 'appliedSearch'>,
): string {
  return JSON.stringify([
    filters.filter,
    filters.verdictFilter,
    filters.authorFilter,
    filters.theoryTagFilter,
    filters.appliedSearch,
  ]);
}

interface MediaVisibleCountResetOptions {
  filter: MediaType | 'ALL';
  verdictFilter: MediaVerdictFilter;
  authorFilter: string;
  theoryTagFilter: string;
  debouncedSearch: string;
  setVisibleCount: Dispatch<SetStateAction<number>>;
  entryToken: string;
  restoredState: MediaCollectionState | undefined;
}

export function useMediaVisibleCountReset({
  filter,
  verdictFilter,
  authorFilter,
  theoryTagFilter,
  debouncedSearch,
  setVisibleCount,
  entryToken,
  restoredState,
}: MediaVisibleCountResetOptions): void {
  useFilteredVisibleCountReset({
    filterSignature: getMediaFilterSignature({
      filter,
      verdictFilter,
      authorFilter,
      theoryTagFilter,
      appliedSearch: debouncedSearch,
    }),
    restoredFilterSignature: restoredState ? getMediaFilterSignature(restoredState) : null,
    entryToken,
    setVisibleCount,
  });
}

const EMPTY_IMPORTED_MEDIA: MediaCollectionState['importedMedia'] = [];

export function useMediaCollectionViewState(builtInCount: number) {
  const { entryToken, shouldRestoreState, snapshot } = useCollectionEntrySnapshot('media');
  const restoredState = snapshot?.route === 'media' ? snapshot.state : undefined;

  const [viewMode, setViewMode] = useEntryState<MediaViewMode>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'viewMode' }), 'GRID', shouldRestoreState,
  );
  const [filter, setFilter] = useEntryState<MediaType | 'ALL'>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'filter' }), 'ALL', shouldRestoreState,
  );
  const [verdictFilter, setVerdictFilter] = useEntryState<MediaVerdictFilter>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'verdictFilter' }), 'ALL', shouldRestoreState,
  );
  const [authorFilter, setAuthorFilter] = useEntryState<string>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'authorFilter' }), 'ALL', shouldRestoreState,
  );
  const [theoryTagFilter, setTheoryTagFilter] = useEntryState<string>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'theoryTagFilter' }), 'ALL', shouldRestoreState,
  );
  const [searchTerm, setSearchTerm] = useEntryState<string>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'searchTerm' }), '', shouldRestoreState,
  );
  const [visibleCount, setVisibleCount] = useEntryState<number>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'visibleCount' }), 12, shouldRestoreState,
  );
  const [importedMedia, setImportedMedia] = useEntryState<MediaCollectionState['importedMedia']>(
    entryToken, getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'importedMedia' }), EMPTY_IMPORTED_MEDIA, shouldRestoreState,
  );
  const restoredAppliedSearch = getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'appliedSearch' });
  const [debouncedSearch, setDebouncedSearch] = useEntryState<string>(
    entryToken, restoredAppliedSearch ?? searchTerm, searchTerm, shouldRestoreState,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => window.clearTimeout(timer);
  }, [entryToken, searchTerm, setDebouncedSearch]);

  const collectionState = useMemo<MediaCollectionState>(
    () => ({
      viewMode, filter, verdictFilter, authorFilter, theoryTagFilter,
      searchTerm, appliedSearch: debouncedSearch, visibleCount, importedMedia,
    }),
    [authorFilter, debouncedSearch, filter, importedMedia, searchTerm, theoryTagFilter, verdictFilter, viewMode, visibleCount],
  );
  const expectedSearch = shouldRestoreState && restoredState ? restoredState.appliedSearch : searchTerm;
  const collection = useCollectionRestoration({
    route: 'media',
    state: collectionState,
    ready: builtInCount + importedMedia.length > 0 && debouncedSearch === expectedSearch,
  });

  return {
    viewMode, setViewMode, filter, setFilter, verdictFilter, setVerdictFilter,
    authorFilter, setAuthorFilter, theoryTagFilter, setTheoryTagFilter,
    searchTerm, setSearchTerm, debouncedSearch, visibleCount, setVisibleCount,
    importedMedia, setImportedMedia,
    entryToken, restoredState, collection,
  };
}
