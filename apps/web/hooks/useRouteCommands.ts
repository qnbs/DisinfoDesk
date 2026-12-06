import { useMemo } from 'react';
import type { TFunction } from 'i18next';
import {
  ArrowLeft, BarChart2, Download, Edit3, FilterX, LayoutGrid, List,
  MessageSquare, Network, PlusCircle, SlidersHorizontal, Table as TableIcon,
} from 'lucide-react';
import type { ArchiveViewMode, AuthorViewMode, MediaViewMode } from './useCollectionRestoration';
import { useRegisterContextualCommands, type ContextualCommand } from '../utils/contextualCommands';

interface ArchiveCommandsInput {
  readonly t: TFunction;
  readonly isFilterOpen: boolean;
  readonly viewMode: ArchiveViewMode;
  readonly activeFilterValues: readonly (string | null)[];
  readonly activeFilterCounts: readonly number[];
  readonly onToggleFilters: () => void;
  readonly onSetViewMode: (mode: ArchiveViewMode) => void;
  readonly onClearFilters: () => void;
  readonly onCreateTheory: () => void;
}

function hasAnyActiveArchiveFilter(
  values: readonly (string | null)[],
  counts: readonly number[],
): boolean {
  return values.some(Boolean) || counts.some((count) => count > 0);
}

export function useArchiveRouteCommands({
  t, isFilterOpen, viewMode, activeFilterValues, activeFilterCounts,
  onToggleFilters, onSetViewMode, onClearFilters, onCreateTheory,
}: ArchiveCommandsInput): void {
  const hasActiveFilters = hasAnyActiveArchiveFilter(activeFilterValues, activeFilterCounts);
  const commands = useMemo<ContextualCommand[]>(() => {
    const sub = t('nav.archive');
    const items: ContextualCommand[] = [
      {
        id: 'ctx-archive-filters',
        title: isFilterOpen ? t('search.context.hideFilters') : t('search.context.showFilters'),
        subtitle: sub,
        aliases: ['filter', 'filters', 'drawer', 'panel', 'filtern', 'archive', 'archiv'],
        icon: SlidersHorizontal,
        isCurrent: isFilterOpen,
        order: 10,
        execute: onToggleFilters,
      },
      {
        id: 'ctx-archive-grid',
        title: t('search.context.viewGrid'),
        subtitle: sub,
        aliases: ['grid', 'cards', 'raster', 'kacheln', 'view', 'ansicht'],
        icon: LayoutGrid,
        isCurrent: viewMode === 'GRID',
        order: 11,
        execute: () => onSetViewMode('GRID'),
      },
      {
        id: 'ctx-archive-list',
        title: t('search.context.viewList'),
        subtitle: sub,
        aliases: ['list', 'liste', 'rows', 'view', 'ansicht'],
        icon: List,
        isCurrent: viewMode === 'LIST',
        order: 12,
        execute: () => onSetViewMode('LIST'),
      },
      {
        id: 'ctx-archive-compact',
        title: t('search.context.viewCompact'),
        subtitle: sub,
        aliases: ['compact', 'table', 'kompakt', 'tabelle', 'view', 'ansicht'],
        icon: TableIcon,
        isCurrent: viewMode === 'COMPACT',
        order: 13,
        execute: () => onSetViewMode('COMPACT'),
      },
      {
        id: 'ctx-archive-new',
        title: t('search.context.newTheory'),
        subtitle: t('nav.editor'),
        aliases: ['new', 'create', 'draft', 'neu', 'erstellen', 'theorie', 'editor', 'lab'],
        icon: PlusCircle,
        order: 15,
        execute: onCreateTheory,
      },
    ];
    if (hasActiveFilters) {
      items.push({
        id: 'ctx-archive-clear',
        title: t('search.context.clearFilters'),
        subtitle: sub,
        aliases: ['clear', 'reset', 'leeren', 'zuruecksetzen', 'filter'],
        icon: FilterX,
        order: 14,
        execute: onClearFilters,
      });
    }
    return items;
  }, [hasActiveFilters, isFilterOpen, onClearFilters, onCreateTheory, onSetViewMode, onToggleFilters, t, viewMode]);

  useRegisterContextualCommands(commands);
}

interface TheoryDetailCommandsInput {
  readonly t: TFunction;
  readonly theoryTitle: string;
  readonly isUserCreated: boolean;
  readonly onDiscuss: () => void;
  readonly onEdit: () => void;
  readonly onBack: () => void;
}

export function useTheoryDetailRouteCommands({
  t, theoryTitle, isUserCreated, onDiscuss, onEdit, onBack,
}: TheoryDetailCommandsInput): void {
  const commands = useMemo<ContextualCommand[]>(() => {
    const items: ContextualCommand[] = [
      {
        id: 'ctx-theory-discuss',
        title: t('search.context.discussTheory'),
        subtitle: theoryTitle,
        aliases: ['discuss', 'chat', 'veritas', 'debunk', 'besprechen', 'fragen'],
        icon: MessageSquare,
        order: 10,
        execute: onDiscuss,
      },
      {
        id: 'ctx-theory-back',
        title: t('search.context.backToArchive'),
        subtitle: t('nav.archive'),
        aliases: ['back', 'return', 'zurueck', 'archive', 'archiv'],
        icon: ArrowLeft,
        order: 12,
        execute: onBack,
      },
    ];
    if (isUserCreated) {
      items.push({
        id: 'ctx-theory-edit',
        title: t('search.context.editTheory'),
        subtitle: theoryTitle,
        aliases: ['edit', 'bearbeiten', 'editor', 'draft', 'entwurf'],
        icon: Edit3,
        order: 11,
        execute: onEdit,
      });
    }
    return items;
  }, [isUserCreated, onBack, onDiscuss, onEdit, t, theoryTitle]);

  useRegisterContextualCommands(commands);
}

interface AuthorLibraryCommandsInput {
  readonly t: TFunction;
  readonly viewMode: AuthorViewMode;
  readonly searchTerm: string;
  readonly activeCategory: string;
  readonly onSetViewMode: (mode: AuthorViewMode) => void;
  readonly onClearFilters: () => void;
}

export function useAuthorLibraryRouteCommands({
  t, viewMode, searchTerm, activeCategory, onSetViewMode, onClearFilters,
}: AuthorLibraryCommandsInput): void {
  const hasActiveFilters = Boolean(searchTerm.trim()) || activeCategory !== 'ALL';
  const commands = useMemo<ContextualCommand[]>(() => {
    const sub = t('nav.authors');
    const items: ContextualCommand[] = [
      {
        id: 'ctx-authors-grid',
        title: t('search.context.viewGrid'),
        subtitle: sub,
        aliases: ['grid', 'cards', 'raster', 'view', 'ansicht', 'authors', 'autoren'],
        icon: LayoutGrid,
        isCurrent: viewMode === 'GRID',
        order: 10,
        execute: () => onSetViewMode('GRID'),
      },
      {
        id: 'ctx-authors-list',
        title: t('search.context.viewList'),
        subtitle: sub,
        aliases: ['list', 'liste', 'view', 'ansicht', 'authors', 'autoren'],
        icon: List,
        isCurrent: viewMode === 'LIST',
        order: 11,
        execute: () => onSetViewMode('LIST'),
      },
      {
        id: 'ctx-authors-network',
        title: t('search.context.viewNetwork'),
        subtitle: sub,
        aliases: ['network', 'graph', 'netzwerk', 'verbindungen', 'view', 'ansicht'],
        icon: Network,
        isCurrent: viewMode === 'NETWORK',
        order: 12,
        execute: () => onSetViewMode('NETWORK'),
      },
    ];
    if (hasActiveFilters) {
      items.push({
        id: 'ctx-authors-clear',
        title: t('search.context.clearFilters'),
        subtitle: sub,
        aliases: ['clear', 'reset', 'leeren', 'zuruecksetzen', 'filter'],
        icon: FilterX,
        order: 13,
        execute: onClearFilters,
      });
    }
    return items;
  }, [hasActiveFilters, onClearFilters, onSetViewMode, t, viewMode]);

  useRegisterContextualCommands(commands);
}

interface MediaCultureCommandsInput {
  readonly t: TFunction;
  readonly viewMode: MediaViewMode;
  readonly activeFilterSelections: readonly string[];
  readonly searchTerm: string;
  readonly onSetViewMode: (mode: MediaViewMode) => void;
  readonly onClearFilters: () => void;
}

export function useMediaCultureRouteCommands({
  t, viewMode, activeFilterSelections, searchTerm, onSetViewMode, onClearFilters,
}: MediaCultureCommandsInput): void {
  const hasActiveFilters = Boolean(searchTerm.trim()) || activeFilterSelections.some((value) => value !== 'ALL');
  const commands = useMemo<ContextualCommand[]>(() => {
    const sub = t('nav.media');
    const items: ContextualCommand[] = [
      {
        id: 'ctx-media-grid',
        title: t('search.context.viewGrid'),
        subtitle: sub,
        aliases: ['grid', 'cards', 'raster', 'view', 'ansicht', 'media', 'medien'],
        icon: LayoutGrid,
        isCurrent: viewMode === 'GRID',
        order: 10,
        execute: () => onSetViewMode('GRID'),
      },
      {
        id: 'ctx-media-analytics',
        title: t('search.context.viewAnalytics'),
        subtitle: sub,
        aliases: ['analytics', 'charts', 'statistik', 'diagramme', 'view', 'ansicht'],
        icon: BarChart2,
        isCurrent: viewMode === 'ANALYTICS',
        order: 11,
        execute: () => onSetViewMode('ANALYTICS'),
      },
    ];
    if (hasActiveFilters) {
      items.push({
        id: 'ctx-media-clear',
        title: t('search.context.clearFilters'),
        subtitle: sub,
        aliases: ['clear', 'reset', 'leeren', 'zuruecksetzen', 'filter'],
        icon: FilterX,
        order: 12,
        execute: onClearFilters,
      });
    }
    return items;
  }, [hasActiveFilters, onClearFilters, onSetViewMode, t, viewMode]);

  useRegisterContextualCommands(commands);
}

interface MediaDetailCommandsInput {
  readonly t: TFunction;
  readonly itemTitle: string | null;
  readonly onExportReport: () => void;
  readonly onBack: () => void;
}

export function useMediaDetailRouteCommands({
  t, itemTitle, onExportReport, onBack,
}: MediaDetailCommandsInput): void {
  const commands = useMemo<ContextualCommand[]>(() => {
    const items: ContextualCommand[] = [
      {
        id: 'ctx-media-back',
        title: t('search.context.backToMedia'),
        subtitle: t('nav.media'),
        aliases: ['back', 'return', 'zurueck', 'media', 'medien'],
        icon: ArrowLeft,
        order: 11,
        execute: onBack,
      },
    ];
    if (itemTitle) {
      items.unshift({
        id: 'ctx-media-export',
        title: t('search.context.exportMediaReport'),
        subtitle: itemTitle,
        aliases: ['export', 'report', 'download', 'bericht', 'herunterladen', 'markdown'],
        icon: Download,
        order: 10,
        execute: onExportReport,
      });
    }
    return items;
  }, [itemTitle, onBack, onExportReport, t]);

  useRegisterContextualCommands(commands);
}
