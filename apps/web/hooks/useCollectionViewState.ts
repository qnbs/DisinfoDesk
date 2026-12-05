import { useLayoutEffect, useMemo, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useAppDispatch } from '../store/hooks';
import { restoreFilterState } from '../store/slices/theoriesSlice';
import type { SortOption } from '../types';
import {
  getCollectionSnapshot,
  useCollectionRestoration,
  type ArchiveCollectionState,
  type AuthorCollectionState,
  type AuthorCategoryKey,
  type AuthorViewMode,
} from './useCollectionRestoration';

interface ArchiveCollectionFilters {
  filterSearch: string;
  filterCategories: string[];
  filterDanger: string[];
  filterTag: string | null;
  sortOption: SortOption;
  theoryCount: number;
}

export function useArchiveCollectionViewState(filters: ArchiveCollectionFilters) {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigationType = useNavigationType();
  const { filterSearch, filterCategories, filterDanger, filterTag, sortOption, theoryCount } = filters;
  const identity = `${location.pathname}${location.search}`;
  const storedSnapshot = navigationType === 'POP'
    ? getCollectionSnapshot('archive', location.key, identity)
    : undefined;
  const restoredState = storedSnapshot?.route === 'archive' ? storedSnapshot.state : undefined;

  const [isFilterOpen, setIsFilterOpen] = useState(restoredState?.isFilterOpen ?? false);
  const [viewMode, setViewMode] = useState(restoredState?.viewMode ?? 'GRID');
  const [visibleCount, setVisibleCount] = useState(restoredState?.visibleCount ?? 12);
  const [localSearch, setLocalSearch] = useState(restoredState?.localSearch ?? filterSearch);
  const currentFilterSignature = JSON.stringify([
    filterSearch,
    filterCategories,
    filterDanger,
    filterTag,
    sortOption,
  ]);
  const restoredFilterSignature = restoredState
    ? JSON.stringify([
      restoredState.filterSearch,
      restoredState.filterCategories,
      restoredState.filterDanger,
      restoredState.filterTag,
      restoredState.sortOption,
    ])
    : currentFilterSignature;
  const filtersRestored = currentFilterSignature === restoredFilterSignature;

  useLayoutEffect(() => {
    if (!restoredState || navigationType !== 'POP' || filtersRestored) return;
    dispatch(restoreFilterState({
      filterSearch: restoredState.filterSearch,
      filterCategories: restoredState.filterCategories,
      filterDanger: restoredState.filterDanger,
      filterTag: restoredState.filterTag,
      sortOption: restoredState.sortOption,
    }));
  }, [dispatch, filtersRestored, navigationType, restoredState]);

  const collectionState = useMemo<ArchiveCollectionState>(
    () => ({
      isFilterOpen,
      viewMode,
      visibleCount,
      localSearch,
      filterSearch,
      filterCategories: [...filterCategories],
      filterDanger: [...filterDanger],
      filterTag,
      sortOption,
    }),
    [filterCategories, filterDanger, filterSearch, filterTag, isFilterOpen, localSearch, sortOption, viewMode, visibleCount],
  );
  const collection = useCollectionRestoration({
    route: 'archive',
    state: collectionState,
    ready: theoryCount > 0 && filtersRestored,
  });

  return {
    isFilterOpen,
    setIsFilterOpen,
    viewMode,
    setViewMode,
    visibleCount,
    setVisibleCount,
    localSearch,
    setLocalSearch,
    collection,
    hasRestoredState: restoredState !== undefined,
    filtersRestored,
    restoredFilterSignature,
  };
}

export function useAuthorCollectionViewState(authorCount: number) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const identity = `${location.pathname}${location.search}`;
  const storedSnapshot = navigationType === 'POP'
    ? getCollectionSnapshot('authors', location.key, identity)
    : undefined;
  const restoredState = storedSnapshot?.route === 'authors' ? storedSnapshot.state : undefined;

  const [searchTerm, setSearchTerm] = useState(restoredState?.searchTerm ?? '');
  const [viewMode, setViewMode] = useState<AuthorViewMode>(restoredState?.viewMode ?? 'GRID');
  const [activeCategory, setActiveCategory] = useState<AuthorCategoryKey>(restoredState?.activeCategory ?? 'ALL');
  const [visibleCount, setVisibleCount] = useState(restoredState?.visibleCount ?? 12);
  const collectionState = useMemo<AuthorCollectionState>(
    () => ({ searchTerm, viewMode, activeCategory, visibleCount }),
    [activeCategory, searchTerm, viewMode, visibleCount],
  );
  const collection = useCollectionRestoration({
    route: 'authors',
    state: collectionState,
    ready: authorCount > 0,
  });

  return {
    searchTerm,
    setSearchTerm,
    viewMode,
    setViewMode,
    activeCategory,
    setActiveCategory,
    visibleCount,
    setVisibleCount,
    collection,
  };
}
