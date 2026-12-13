import { useMemo } from 'react';
import {
  useCollectionRestoration,
  type AnalysesCollectionState,
  type AnalysesFilterType,
  type AnalysesSortDir,
  type AnalysesSortField,
} from './useCollectionRestoration';
import {
  getRestoredValue,
  useCollectionEntrySnapshot,
  useEntryState,
  useFilteredVisibleCountReset,
} from './useCollectionViewState';

const INITIAL_BATCH_SIZE = 12;

function getAnalysesFilterSignature(
  state: Pick<AnalysesCollectionState, 'searchQuery' | 'filterType' | 'sortField' | 'sortDir'>,
): string {
  return JSON.stringify([state.searchQuery, state.filterType, state.sortField, state.sortDir]);
}

export function useAnalysesCollectionViewState(ready: boolean) {
  const { entryToken, shouldRestoreState, snapshot } = useCollectionEntrySnapshot('analyses');
  const restoredState = snapshot?.route === 'analyses' ? snapshot.state : undefined;

  const [searchQuery, setSearchQuery] = useEntryState<string>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'searchQuery' }),
    '',
    shouldRestoreState,
  );
  const [filterType, setFilterType] = useEntryState<AnalysesFilterType>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'filterType' }),
    'all',
    shouldRestoreState,
  );
  const [sortField, setSortField] = useEntryState<AnalysesSortField>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'sortField' }),
    'timestamp',
    shouldRestoreState,
  );
  const [sortDir, setSortDir] = useEntryState<AnalysesSortDir>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'sortDir' }),
    'desc',
    shouldRestoreState,
  );
  const [visibleCount, setVisibleCount] = useEntryState<number>(
    entryToken,
    getRestoredValue({ state: restoredState, shouldRestore: shouldRestoreState, key: 'visibleCount' }),
    INITIAL_BATCH_SIZE,
    shouldRestoreState,
  );

  useFilteredVisibleCountReset({
    filterSignature: getAnalysesFilterSignature({ searchQuery, filterType, sortField, sortDir }),
    restoredFilterSignature: restoredState ? getAnalysesFilterSignature(restoredState) : null,
    entryToken,
    setVisibleCount,
  });

  const collectionState = useMemo<AnalysesCollectionState>(
    () => ({ searchQuery, filterType, sortField, sortDir, visibleCount }),
    [filterType, searchQuery, sortDir, sortField, visibleCount],
  );
  const collection = useCollectionRestoration({
    route: 'analyses',
    state: collectionState,
    ready,
  });

  return {
    searchQuery,
    setSearchQuery,
    filterType,
    setFilterType,
    sortField,
    setSortField,
    sortDir,
    setSortDir,
    visibleCount,
    setVisibleCount,
    collection,
  };
}
