import { useMemo } from 'react';
import type { TFunction } from 'i18next';
import {
  ArrowLeft, BarChart2, Download, Edit3, FilterX, LayoutGrid, List,
  MessageSquare, Network, PlusCircle, SlidersHorizontal, Table as TableIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ArchiveViewMode, AuthorViewMode, MediaViewMode } from './useCollectionRestoration';
import { useRegisterContextualCommands, type ContextualCommand } from '../utils/contextualCommands';

interface ViewModeSpec<M extends string> {
  readonly mode: M;
  readonly id: string;
  readonly titleKey: string;
  readonly aliases: readonly string[];
  readonly icon: LucideIcon;
  readonly order: number;
}

interface BuildViewModesInput<M extends string> {
  readonly specs: readonly ViewModeSpec<M>[];
  readonly currentMode: M;
  readonly subtitle: string;
  readonly t: TFunction;
  readonly onSetViewMode: (mode: M) => void;
}

function buildViewModeCommands<M extends string>({
  specs, currentMode, subtitle, t, onSetViewMode,
}: BuildViewModesInput<M>): ContextualCommand[] {
  return specs.map((spec) => ({
    id: spec.id,
    title: t(spec.titleKey),
    subtitle,
    aliases: spec.aliases,
    icon: spec.icon,
    isCurrent: currentMode === spec.mode,
    order: spec.order,
    execute: () => onSetViewMode(spec.mode),
  }));
}

interface ClearFiltersCommandInput {
  readonly id: string;
  readonly subtitle: string;
  readonly order: number;
  readonly t: TFunction;
  readonly onClear: () => void;
}

function buildClearFiltersCommand({
  id, subtitle, order, t, onClear,
}: ClearFiltersCommandInput): ContextualCommand {
  return {
    id,
    title: t('search.context.clearFilters'),
    subtitle,
    aliases: ['clear', 'reset', 'leeren', 'zuruecksetzen', 'filter'],
    icon: FilterX,
    order,
    execute: onClear,
  };
}

interface CollectionViewCommandsInput<M extends string> {
  readonly t: TFunction;
  readonly subtitleKey: string;
  readonly specs: readonly ViewModeSpec<M>[];
  readonly viewMode: M;
  readonly hasActiveFilters: boolean;
  readonly clearCommandId: string;
  readonly clearOrder: number;
  readonly onSetViewMode: (mode: M) => void;
  readonly onClearFilters: () => void;
}

function useCollectionViewRouteCommands<M extends string>({
  t, subtitleKey, specs, viewMode, hasActiveFilters,
  clearCommandId, clearOrder, onSetViewMode, onClearFilters,
}: CollectionViewCommandsInput<M>): void {
  const commands = useMemo<ContextualCommand[]>(() => {
    const subtitle = t(subtitleKey);
    const items = buildViewModeCommands({ specs, currentMode: viewMode, subtitle, t, onSetViewMode });
    if (hasActiveFilters) {
      items.push(buildClearFiltersCommand({ id: clearCommandId, subtitle, order: clearOrder, t, onClear: onClearFilters }));
    }
    return items;
  }, [clearCommandId, clearOrder, hasActiveFilters, onClearFilters, onSetViewMode, specs, subtitleKey, t, viewMode]);

  useRegisterContextualCommands(commands);
}

const ARCHIVE_VIEW_SPECS: readonly ViewModeSpec<ArchiveViewMode>[] = [
  { mode: 'GRID', id: 'ctx-archive-grid', titleKey: 'search.context.viewGrid', aliases: ['grid', 'cards', 'raster', 'kacheln', 'view', 'ansicht'], icon: LayoutGrid, order: 11 },
  { mode: 'LIST', id: 'ctx-archive-list', titleKey: 'search.context.viewList', aliases: ['list', 'liste', 'rows', 'view', 'ansicht'], icon: List, order: 12 },
  { mode: 'COMPACT', id: 'ctx-archive-compact', titleKey: 'search.context.viewCompact', aliases: ['compact', 'table', 'kompakt', 'tabelle', 'view', 'ansicht'], icon: TableIcon, order: 13 },
];

const AUTHOR_VIEW_SPECS: readonly ViewModeSpec<AuthorViewMode>[] = [
  { mode: 'GRID', id: 'ctx-authors-grid', titleKey: 'search.context.viewGrid', aliases: ['grid', 'cards', 'raster', 'view', 'ansicht', 'authors', 'autoren'], icon: LayoutGrid, order: 10 },
  { mode: 'LIST', id: 'ctx-authors-list', titleKey: 'search.context.viewList', aliases: ['list', 'liste', 'view', 'ansicht', 'authors', 'autoren'], icon: List, order: 11 },
  { mode: 'NETWORK', id: 'ctx-authors-network', titleKey: 'search.context.viewNetwork', aliases: ['network', 'graph', 'netzwerk', 'verbindungen', 'view', 'ansicht'], icon: Network, order: 12 },
];

const MEDIA_VIEW_SPECS: readonly ViewModeSpec<MediaViewMode>[] = [
  { mode: 'GRID', id: 'ctx-media-grid', titleKey: 'search.context.viewGrid', aliases: ['grid', 'cards', 'raster', 'view', 'ansicht', 'media', 'medien'], icon: LayoutGrid, order: 10 },
  { mode: 'ANALYTICS', id: 'ctx-media-analytics', titleKey: 'search.context.viewAnalytics', aliases: ['analytics', 'charts', 'statistik', 'diagramme', 'view', 'ansicht'], icon: BarChart2, order: 11 },
];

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

export function useArchiveRouteCommands({
  t, isFilterOpen, viewMode, activeFilterValues, activeFilterCounts,
  onToggleFilters, onSetViewMode, onClearFilters, onCreateTheory,
}: ArchiveCommandsInput): void {
  const hasActiveFilters = activeFilterValues.some(Boolean) || activeFilterCounts.some((count) => count > 0);
  const commands = useMemo<ContextualCommand[]>(() => {
    const subtitle = t('nav.archive');
    const items: ContextualCommand[] = [
      {
        id: 'ctx-archive-filters',
        title: isFilterOpen ? t('search.context.hideFilters') : t('search.context.showFilters'),
        subtitle,
        aliases: ['filter', 'filters', 'drawer', 'panel', 'filtern', 'archive', 'archiv'],
        icon: SlidersHorizontal,
        isCurrent: isFilterOpen,
        order: 10,
        execute: onToggleFilters,
      },
      ...buildViewModeCommands({ specs: ARCHIVE_VIEW_SPECS, currentMode: viewMode, subtitle, t, onSetViewMode }),
      {
        id: 'ctx-archive-new',
        title: t('search.context.newTheory'),
        subtitle: t('nav.editor'),
        aliases: ['new', 'create', 'draft', 'neu', 'erstellen', 'theorie', 'editor', 'lab'],
        icon: PlusCircle,
        navigates: true,
        order: 15,
        execute: onCreateTheory,
      },
    ];
    if (hasActiveFilters) {
      items.push(buildClearFiltersCommand({ id: 'ctx-archive-clear', subtitle, order: 14, t, onClear: onClearFilters }));
    }
    return items;
  }, [hasActiveFilters, isFilterOpen, onClearFilters, onCreateTheory, onSetViewMode, onToggleFilters, t, viewMode]);

  useRegisterContextualCommands(commands);
}

interface DetailBackCommandInput {
  readonly id: string;
  readonly order: number;
  readonly isAnalysesReturn: boolean;
  readonly primaryTitleKey: string;
  readonly primarySubtitleKey: string;
  readonly primaryAliases: readonly string[];
  readonly t: TFunction;
  readonly onBack: () => void;
}

const ANALYSES_BACK_ALIASES: readonly string[] = [
  'back', 'return', 'zurueck', 'analyses', 'analysen', 'saved', 'gespeichert',
];

function buildDetailBackCommand({
  id, order, isAnalysesReturn, primaryTitleKey, primarySubtitleKey, primaryAliases, t, onBack,
}: DetailBackCommandInput): ContextualCommand {
  return {
    id,
    title: t(isAnalysesReturn ? 'search.context.backToAnalyses' : primaryTitleKey),
    subtitle: t(isAnalysesReturn ? 'nav.analyses' : primarySubtitleKey),
    aliases: isAnalysesReturn ? ANALYSES_BACK_ALIASES : primaryAliases,
    icon: ArrowLeft,
    navigates: true,
    order,
    execute: onBack,
  };
}

interface TheoryDetailCommandsInput {
  readonly t: TFunction;
  readonly theoryTitle: string | null;
  readonly isUserCreated: boolean;
  readonly isAnalysesReturn?: boolean;
  readonly onDiscuss?: () => void;
  readonly onEdit?: () => void;
  readonly onBack: () => void;
}

export function useTheoryDetailRouteCommands({
  t, theoryTitle, isUserCreated, isAnalysesReturn = false, onDiscuss, onEdit, onBack,
}: TheoryDetailCommandsInput): void {
  const commands = useMemo<ContextualCommand[]>(() => {
    const items: ContextualCommand[] = [
      buildDetailBackCommand({
        id: 'ctx-theory-back',
        order: 12,
        isAnalysesReturn,
        primaryTitleKey: 'search.context.backToArchive',
        primarySubtitleKey: 'nav.archive',
        primaryAliases: ['back', 'return', 'zurueck', 'archive', 'archiv'],
        t,
        onBack,
      }),
    ];
    if (theoryTitle) {
      if (onDiscuss) {
        items.unshift({
          id: 'ctx-theory-discuss',
          title: t('search.context.discussTheory'),
          subtitle: theoryTitle,
          aliases: ['discuss', 'chat', 'veritas', 'debunk', 'besprechen', 'fragen'],
          icon: MessageSquare,
          navigates: true,
          order: 10,
          execute: onDiscuss,
        });
      }
      if (isUserCreated && onEdit) {
        items.push({
          id: 'ctx-theory-edit',
          title: t('search.context.editTheory'),
          subtitle: theoryTitle,
          aliases: ['edit', 'bearbeiten', 'editor', 'draft', 'entwurf'],
          icon: Edit3,
          navigates: true,
          order: 11,
          execute: onEdit,
        });
      }
    }
    return items;
  }, [isAnalysesReturn, isUserCreated, onBack, onDiscuss, onEdit, t, theoryTitle]);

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
  useCollectionViewRouteCommands({
    t,
    subtitleKey: 'nav.authors',
    specs: AUTHOR_VIEW_SPECS,
    viewMode,
    hasActiveFilters: Boolean(searchTerm) || activeCategory !== 'ALL',
    clearCommandId: 'ctx-authors-clear',
    clearOrder: 13,
    onSetViewMode,
    onClearFilters,
  });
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
  useCollectionViewRouteCommands({
    t,
    subtitleKey: 'nav.media',
    specs: MEDIA_VIEW_SPECS,
    viewMode,
    hasActiveFilters: Boolean(searchTerm) || activeFilterSelections.some((value) => value !== 'ALL'),
    clearCommandId: 'ctx-media-clear',
    clearOrder: 12,
    onSetViewMode,
    onClearFilters,
  });
}

interface MediaDetailCommandsInput {
  readonly t: TFunction;
  readonly itemTitle: string | null;
  readonly isAnalysesReturn?: boolean;
  readonly onExportReport: () => void;
  readonly onBack: () => void;
}

export function useMediaDetailRouteCommands({
  t, itemTitle, isAnalysesReturn = false, onExportReport, onBack,
}: MediaDetailCommandsInput): void {
  const commands = useMemo<ContextualCommand[]>(() => {
    const items: ContextualCommand[] = [
      buildDetailBackCommand({
        id: 'ctx-media-back',
        order: 11,
        isAnalysesReturn,
        primaryTitleKey: 'search.context.backToMedia',
        primarySubtitleKey: 'nav.media',
        primaryAliases: ['back', 'return', 'zurueck', 'media', 'medien'],
        t,
        onBack,
      }),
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
  }, [isAnalysesReturn, itemTitle, onBack, onExportReport, t]);

  useRegisterContextualCommands(commands);
}
