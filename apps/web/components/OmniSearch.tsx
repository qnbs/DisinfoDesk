import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MEDIA_ITEMS } from '../constants';
import { AUTHORS_FULL } from '../data/enriched';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setLanguage as setReduxLanguage, updateSetting } from '../store/slices/settingsSlice';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { dbService } from '../services/dbService';
import { getCachedRetrievalIndex } from '../services/hybrid/localRetrieval';
import {
  buildNavigationCommands,
  buildSystemActionCommands,
  clearRecentCommandIds,
  isCommandModeQuery,
  rankCommands,
  readRecentCommandIds,
  recordRecentCommandId,
  stripCommandPrefix,
  type PaletteCommand,
  type PaletteGroupId,
  type SystemActionId,
} from '../utils/commandRegistry';
import { Badge } from './ui/Common';
import {
  commandToDisplayItem,
  groupIcon,
  optionDomId,
  retrievalHitToDisplayItem,
  trapDialogFocus,
  type PaletteDisplayItem,
} from './search/omniSearchHelpers';
import {
  EmptyResults,
  SearchFooter,
  SearchHeader,
  StatusBanner,
} from './search/OmniSearchParts';

interface PaletteGroup {
  readonly id: PaletteGroupId;
  readonly items: readonly PaletteDisplayItem[];
}

function buildPaletteGroups(
  query: string,
  navCommands: readonly PaletteCommand[],
  actionCommands: readonly PaletteCommand[],
  recentIds: readonly string[],
  retrievalItems: readonly PaletteDisplayItem[],
): PaletteGroup[] {
  if (isCommandModeQuery(query)) {
    const matchedActions = rankCommands(actionCommands, stripCommandPrefix(query)).map((c) => commandToDisplayItem(c));
    return matchedActions.length > 0 ? [{ id: 'COMMANDS', items: matchedActions }] : [];
  }

  const trimmed = query.trim();
  if (!trimmed) {
    const commandMap = new Map([...navCommands, ...actionCommands].map((c) => [c.id, c]));
    const recentItems = recentIds
      .map((id) => commandMap.get(id))
      .filter((c): c is PaletteCommand => Boolean(c))
      .map((c) => commandToDisplayItem(c, true));
    const groups: PaletteGroup[] = [];
    if (recentItems.length > 0) groups.push({ id: 'RECENT', items: recentItems });
    groups.push({ id: 'NAVIGATION', items: navCommands.map((c) => commandToDisplayItem(c)) });
    groups.push({ id: 'COMMANDS', items: actionCommands.map((c) => commandToDisplayItem(c)) });
    return groups;
  }

  const matchedNav = rankCommands(navCommands, trimmed).slice(0, 8).map((c) => commandToDisplayItem(c));
  const matchedActions = rankCommands(actionCommands, trimmed).slice(0, 6).map((c) => commandToDisplayItem(c));
  const groups: PaletteGroup[] = [];
  if (matchedNav.length > 0) groups.push({ id: 'NAVIGATION', items: matchedNav });
  if (matchedActions.length > 0) groups.push({ id: 'COMMANDS', items: matchedActions });
  if (retrievalItems.length > 0) groups.push({ id: 'DATABASE', items: retrievalItems });
  return groups;
}

function nextKeyboardIndex(key: string, current: number, total: number): number | null {
  if (total <= 0) return null;
  if (key === 'ArrowDown') return (current + 1) % total;
  if (key === 'ArrowUp') return (current - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return null;
}

const useCommandPalette = (isOpen: boolean, onClose: () => void) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecentCommandIds());
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const shouldRestoreFocusRef = useRef(true);

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { language, setLanguage } = useLanguage();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings.config);
  const theories = useAppSelector(selectAllTheories);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    shouldRestoreFocusRef.current = true;
    const rafId = requestAnimationFrame(() => inputRef.current?.focus());

    const onDocKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (dialogRef.current) trapDialogFocus(dialogRef.current, event);
    };
    document.addEventListener('keydown', onDocKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onDocKeyDown);
      if (shouldRestoreFocusRef.current) previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  const commandCtx = useMemo(() => ({
    t,
    language,
    pathname,
    appearancePreference: settings.appearancePreference,
    highContrast: settings.highContrast,
    reducedMotion: settings.reducedMotion,
    hasRecents: recentIds.length > 0,
  }), [t, language, pathname, settings.appearancePreference, settings.highContrast, settings.reducedMotion, recentIds.length]);

  const navCommands = useMemo(() => buildNavigationCommands(commandCtx), [commandCtx]);
  const actionCommands = useMemo(() => buildSystemActionCommands(commandCtx), [commandCtx]);
  const validCommandIds = useMemo(
    () => new Set([...navCommands, ...actionCommands].map((c) => c.id)),
    [navCommands, actionCommands],
  );

  const retrievalItems = useMemo<PaletteDisplayItem[]>(() => {
    const trimmed = query.trim();
    if (!trimmed || isCommandModeQuery(query)) return [];
    const retrievalIndex = getCachedRetrievalIndex({
      language,
      theories,
      authors: AUTHORS_FULL,
      media: MEDIA_ITEMS,
    });
    return retrievalIndex.search(trimmed, { limit: 16, includeExcerpts: false }).hits.map(retrievalHitToDisplayItem);
  }, [query, language, theories]);

  const groups = useMemo(
    () => buildPaletteGroups(query, navCommands, actionCommands, recentIds, retrievalItems),
    [query, navCommands, actionCommands, recentIds, retrievalItems],
  );

  const flatResults = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const safeSelectedIndex = flatResults.length > 0 ? Math.min(selectedIndex, flatResults.length - 1) : -1;

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
    setSelectedIndex(0);
    setActionError(null);
  }, []);

  const runVaultExport = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    setActionError(null);
    try {
      const blob = await dbService.exportFullDatabase();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'disinfodesk_quick_export.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setRecentIds(recordRecentCommandId('act-export', validCommandIds));
      onClose();
    } catch {
      setActionError(t('search.status.exportError'));
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, onClose, t, validCommandIds]);

  const executeSystemAction = useCallback((actionId: SystemActionId, commandId: string) => {
    if (actionId === 'export-vault') {
      void runVaultExport();
      return;
    }
    if (actionId === 'clear-recents') {
      clearRecentCommandIds();
      setRecentIds([]);
      setSelectedIndex(0);
      return;
    }
    if (actionId === 'reload-app') {
      window.location.reload();
      return;
    }
    if (actionId === 'toggle-language') {
      const nextLang = language === 'de' ? 'en' : 'de';
      setLanguage(nextLang);
      dispatch(setReduxLanguage(nextLang));
    } else if (actionId === 'theme-dark' || actionId === 'theme-light' || actionId === 'theme-system') {
      const appearance = actionId.replace('theme-', '') as 'dark' | 'light' | 'system';
      dispatch(updateSetting({ key: 'appearancePreference', value: appearance }));
    } else if (actionId === 'toggle-contrast') {
      dispatch(updateSetting({ key: 'highContrast', value: !settings.highContrast }));
    } else if (actionId === 'toggle-motion') {
      dispatch(updateSetting({ key: 'reducedMotion', value: !settings.reducedMotion }));
    }
    setRecentIds(recordRecentCommandId(commandId, validCommandIds));
    onClose();
  }, [dispatch, language, onClose, runVaultExport, setLanguage, settings.highContrast, settings.reducedMotion, validCommandIds]);

  const handleSelect = useCallback((item: PaletteDisplayItem) => {
    if (item.kind === 'ACTION' && item.actionId) {
      executeSystemAction(item.actionId, item.id);
      return;
    }
    if (item.link) {
      if (item.kind === 'NAV') {
        setRecentIds(recordRecentCommandId(item.id, validCommandIds));
      }
      shouldRestoreFocusRef.current = false;
      navigate(item.link);
      onClose();
    }
  }, [executeSystemAction, navigate, onClose, validCommandIds]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const next = nextKeyboardIndex(event.key, safeSelectedIndex, flatResults.length);
    if (next !== null) {
      event.preventDefault();
      setSelectedIndex(next);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const target = safeSelectedIndex >= 0 ? flatResults[safeSelectedIndex] : undefined;
      if (target) handleSelect(target);
    }
  }, [flatResults, handleSelect, safeSelectedIndex]);

  return {
    dialogRef,
    inputRef,
    query,
    groups,
    flatResults,
    safeSelectedIndex,
    setSelectedIndex,
    isExporting,
    actionError,
    handleQueryChange,
    handleSelect,
    handleKeyDown,
    t,
  };
};

interface ResultRowProps {
  readonly item: PaletteDisplayItem;
  readonly isSelected: boolean;
  readonly index: number;
  readonly onHover: (index: number) => void;
  readonly onSelect: (item: PaletteDisplayItem) => void;
  readonly t: ReturnType<typeof useTranslation>['t'];
}

const ResultRow: React.FC<ResultRowProps> = ({ item, isSelected, index, onHover, onSelect, t }) => {
  const rowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [isSelected]);

  return (
    <button
      ref={rowRef}
      type="button"
      role="option"
      id={optionDomId(item)}
      aria-selected={isSelected}
      onClick={() => onSelect(item)}
      onMouseEnter={() => onHover(index)}
      className={`group relative flex min-h-11 w-full items-center justify-between gap-3 overflow-hidden rounded-lg border-l-2 px-3 py-2.5 text-left font-mono transition-colors ${
        isSelected
          ? 'border-l-accent-cyan bg-slate-900 text-white shadow-md'
          : 'border-l-transparent text-slate-300 hover:bg-slate-900/60 hover:text-white'
      }`}
    >
      {isSelected && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-accent-cyan/5 motion-reduce:hidden" />}
      <div className="relative z-10 flex min-w-0 items-center gap-3.5">
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
          isSelected
            ? 'border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan'
            : 'border-slate-800 bg-slate-950 text-slate-300'
        }`}
        >
          {item.icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wide">
            <span className="truncate">{item.title}</span>
            {item.kind === 'ACTION' && (
              <Badge label={t('search.badgeCmd')} className="border-slate-700 px-1.5 py-0 text-[9px] text-slate-300" />
            )}
            {item.isCurrent && (
              <Badge
                label={item.kind === 'NAV' ? t('search.status.currentRoute') : t('search.status.active')}
                className="border-accent-cyan/40 bg-accent-cyan/10 px-1.5 py-0 text-[9px] text-accent-cyan"
              />
            )}
          </div>
          <div className={`truncate text-[11px] ${isSelected ? 'text-accent-cyan' : 'text-slate-400'}`}>
            {item.subtitle}
          </div>
        </div>
      </div>
      {isSelected && <ChevronRight size={15} aria-hidden="true" className="relative z-10 shrink-0 text-accent-cyan" />}
    </button>
  );
};

const GROUP_LABEL_KEY: Readonly<Record<PaletteGroupId, string>> = {
  RECENT: 'search.groups.recent',
  COMMANDS: 'search.groups.commands',
  NAVIGATION: 'search.groups.navigation',
  DATABASE: 'search.groups.database',
};

const OmniSearchModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const {
    dialogRef,
    inputRef,
    query,
    groups,
    flatResults,
    safeSelectedIndex,
    setSelectedIndex,
    isExporting,
    actionError,
    handleQueryChange,
    handleSelect,
    handleKeyDown,
    t,
  } = useCommandPalette(isOpen, onClose);

  const activeItem = safeSelectedIndex >= 0 ? flatResults[safeSelectedIndex] : undefined;
  const activeOptionId = activeItem ? optionDomId(activeItem) : undefined;
  let runningIndex = 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/75 px-2 pt-[calc(1rem+env(safe-area-inset-top))] backdrop-blur-md animate-fade-in motion-reduce:animate-none md:px-4 md:pt-[12vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('search.ariaLabel')}
      data-omnisearch-dialog="true"
    >
      <div
        ref={dialogRef}
        className="flex max-h-[78dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-[var(--dd-color-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.75)] ring-1 ring-accent-cyan/20 animate-fade-in-scale motion-reduce:animate-none md:max-h-[70vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <SearchHeader
          inputRef={inputRef}
          query={query}
          activeOptionId={activeOptionId}
          onQueryChange={handleQueryChange}
          onKeyDown={handleKeyDown}
          onDismiss={onClose}
          t={t}
        />
        <StatusBanner isBusy={isExporting} errorMessage={actionError} t={t} />
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {flatResults.length === 0
            ? t('search.status.noResultsAnnounce')
            : t('search.status.resultsCount', { count: flatResults.length })}
        </p>
        <div
          id="omnisearch-listbox"
          role="listbox"
          aria-label={t('search.resultsLabel')}
          className="custom-scrollbar flex-1 overflow-y-auto overscroll-contain bg-[var(--dd-color-surface)]"
        >
          {flatResults.length === 0 ? (
            <EmptyResults t={t} />
          ) : (
            <div className="space-y-4 p-2.5">
              {groups.map((group) => (
                <div key={group.id} role="group" aria-labelledby={`omnisearch-group-${group.id}`}>
                  <div
                    id={`omnisearch-group-${group.id}`}
                    className="mb-1.5 flex items-center gap-2 px-2 font-mono text-[10px] font-bold tracking-widest text-slate-300 uppercase"
                  >
                    {groupIcon(group.id)}
                    <span>{t(GROUP_LABEL_KEY[group.id])}</span>
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const idx = runningIndex++;
                      return (
                        <ResultRow
                          key={`${group.id}-${item.kind}-${item.id}`}
                          item={item}
                          isSelected={idx === safeSelectedIndex}
                          index={idx}
                          onHover={setSelectedIndex}
                          onSelect={handleSelect}
                          t={t}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <SearchFooter resultCount={flatResults.length} activeItem={activeItem} t={t} />
      </div>
    </div>
  );
};

export const OmniSearch: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return <OmniSearchModal isOpen={isOpen} onClose={onClose} />;
};
