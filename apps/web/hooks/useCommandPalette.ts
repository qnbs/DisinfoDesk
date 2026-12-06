import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MEDIA_ITEMS } from '../constants';
import { RECENT_COMMANDS_KEY } from '../config/storageNames';
import { AUTHORS_FULL } from '../data/enriched';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setLanguage as setReduxLanguage } from '../store/slices/settingsSlice';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { getCachedRetrievalIndex } from '../services/hybrid/localRetrieval';
import {
  buildNavigationCommands,
  buildSystemActionCommands,
  clearRecentCommandIds,
  isCommandModeQuery,
  KNOWN_COMMAND_IDS,
  rankCommands,
  readRecentCommandIds,
  recordRecentCommandId,
  stripCommandPrefix,
  type PaletteCommand,
  type PaletteGroupId,
  type SystemActionId,
} from '../utils/commandRegistry';
import {
  commandToDisplayItem,
  retrievalHitToDisplayItem,
  trapDialogFocus,
  type PaletteDisplayItem,
} from '../components/search/omniSearchHelpers';

export interface PaletteGroup {
  readonly id: PaletteGroupId;
  readonly items: readonly PaletteDisplayItem[];
}

interface BuildGroupsInput {
  readonly query: string;
  readonly navCommands: readonly PaletteCommand[];
  readonly actionCommands: readonly PaletteCommand[];
  readonly recentIds: readonly string[];
  readonly retrievalItems: readonly PaletteDisplayItem[];
}

function buildEmptyQueryGroups({ navCommands, actionCommands, recentIds }: Pick<BuildGroupsInput, 'navCommands' | 'actionCommands' | 'recentIds'>): PaletteGroup[] {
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

function buildPaletteGroups(input: BuildGroupsInput): PaletteGroup[] {
  const { query, navCommands, actionCommands, recentIds, retrievalItems } = input;
  if (isCommandModeQuery(query)) {
    const matched = rankCommands({ commands: actionCommands, rawQuery: stripCommandPrefix(query) }).map((c) => commandToDisplayItem(c));
    return matched.length > 0 ? [{ id: 'COMMANDS', items: matched }] : [];
  }
  const trimmed = query.trim();
  if (!trimmed) return buildEmptyQueryGroups({ navCommands, actionCommands, recentIds });

  const matchedNav = rankCommands({ commands: navCommands, rawQuery: trimmed }).slice(0, 8).map((c) => commandToDisplayItem(c));
  const matchedActions = rankCommands({ commands: actionCommands, rawQuery: trimmed }).slice(0, 6).map((c) => commandToDisplayItem(c));
  const groups: PaletteGroup[] = [];
  if (matchedNav.length > 0) groups.push({ id: 'NAVIGATION', items: matchedNav });
  if (matchedActions.length > 0) groups.push({ id: 'COMMANDS', items: matchedActions });
  if (retrievalItems.length > 0) groups.push({ id: 'DATABASE', items: retrievalItems });
  return groups;
}

interface KeyMoveInput {
  readonly key: string;
  readonly current: number;
  readonly total: number;
  readonly allowBoundaryKeys: boolean;
}

function nextKeyboardIndex({ key, current, total, allowBoundaryKeys }: KeyMoveInput): number | null {
  if (total <= 0) return null;
  if (key === 'ArrowDown') return (current + 1) % total;
  if (key === 'ArrowUp') return (current - 1 + total) % total;
  if (allowBoundaryKeys && key === 'Home') return 0;
  if (allowBoundaryKeys && key === 'End') return total - 1;
  return null;
}

function restoreUsableFocus(previous: HTMLElement | null): void {
  if (previous?.isConnected) {
    previous.focus();
    return;
  }
  const fallback = document.querySelector<HTMLElement>('[aria-controls="mobile-nav-sheet"], #main-content');
  fallback?.focus();
}

function focusDestinationMain(): void {
  requestAnimationFrame(() => {
    document.getElementById('main-content')?.focus();
  });
}

function usePaletteFocusLifecycle(isOpen: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const focusModeRef = useRef<'restore' | 'destination'>('restore');

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    focusModeRef.current = 'restore';
    const rafId = requestAnimationFrame(() => inputRef.current?.focus());

    const onDocKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (event.isComposing) return;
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
      if (focusModeRef.current === 'destination') {
        focusDestinationMain();
      } else {
        restoreUsableFocus(previousFocusRef.current);
      }
    };
  }, [isOpen, onClose]);

  return { dialogRef, inputRef, focusModeRef };
}

function useSyncedRecents() {
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecentCommandIds(KNOWN_COMMAND_IDS));

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === RECENT_COMMANDS_KEY) {
        setRecentIds(readRecentCommandIds(KNOWN_COMMAND_IDS));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const recordRecent = useCallback((commandId: string) => {
    setRecentIds(recordRecentCommandId({ commandId, validIds: KNOWN_COMMAND_IDS }));
  }, []);

  const clearRecents = useCallback(() => {
    clearRecentCommandIds();
    setRecentIds([]);
  }, []);

  return { recentIds, recordRecent, clearRecents };
}

interface ActionHandlerDeps {
  readonly language: ReturnType<typeof useLanguage>['language'];
  readonly setLanguage: ReturnType<typeof useLanguage>['setLanguage'];
  readonly dispatch: ReturnType<typeof useAppDispatch>;
  readonly updateSetting: ReturnType<typeof useSettings>['updateSetting'];
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
  readonly runVaultExport: () => Promise<void>;
  readonly clearRecents: () => void;
  readonly recordRecent: (commandId: string) => void;
  readonly resetSelection: () => void;
  readonly onClose: () => void;
}

function createSystemActionHandlers(deps: ActionHandlerDeps): Record<SystemActionId, () => void> {
  const applyAndClose = (commandId: string, fn: () => void) => () => {
    fn();
    deps.recordRecent(commandId);
    deps.onClose();
  };

  return {
    'export-vault': () => void deps.runVaultExport(),
    'clear-recents': () => {
      deps.clearRecents();
      deps.resetSelection();
    },
    'reload-app': () => window.location.reload(),
    'toggle-language': applyAndClose('act-lang', () => {
      const nextLang = deps.language === 'de' ? 'en' : 'de';
      deps.setLanguage(nextLang);
      deps.dispatch(setReduxLanguage(nextLang));
    }),
    'theme-dark': applyAndClose('act-theme-dark', () => deps.updateSetting('appearancePreference', 'dark')),
    'theme-light': applyAndClose('act-theme-light', () => deps.updateSetting('appearancePreference', 'light')),
    'theme-system': applyAndClose('act-theme-system', () => deps.updateSetting('appearancePreference', 'system')),
    'toggle-contrast': applyAndClose('act-contrast', () => deps.updateSetting('highContrast', !deps.highContrast)),
    'toggle-motion': applyAndClose('act-motion', () => deps.updateSetting('reducedMotion', !deps.reducedMotion)),
  };
}

export function useCommandPalette(isOpen: boolean, onClose: () => void) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { dialogRef, inputRef, focusModeRef } = usePaletteFocusLifecycle(isOpen, onClose);
  const { recentIds, recordRecent, clearRecents } = useSyncedRecents();

  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { language, setLanguage } = useLanguage();
  const { settings, updateSetting, exportData } = useSettings();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const theories = useAppSelector(selectAllTheories);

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

  const retrievalItems = useMemo<PaletteDisplayItem[]>(() => {
    const trimmed = query.trim();
    if (!trimmed || isCommandModeQuery(query)) return [];
    const retrievalIndex = getCachedRetrievalIndex({ language, theories, authors: AUTHORS_FULL, media: MEDIA_ITEMS });
    return retrievalIndex.search(trimmed, { limit: 16, includeExcerpts: false }).hits.map(retrievalHitToDisplayItem);
  }, [query, language, theories]);

  const groups = useMemo(
    () => buildPaletteGroups({ query, navCommands, actionCommands, recentIds, retrievalItems }),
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
      await exportData();
      recordRecent('act-export');
      onClose();
    } catch {
      setActionError(t('search.status.exportError'));
    } finally {
      setIsExporting(false);
    }
  }, [exportData, isExporting, onClose, recordRecent, t]);

  const resetSelection = useCallback(() => setSelectedIndex(0), []);
  const actionHandlers = useMemo(
    () => createSystemActionHandlers({
      language,
      setLanguage,
      dispatch,
      updateSetting,
      highContrast: settings.highContrast,
      reducedMotion: settings.reducedMotion,
      runVaultExport,
      clearRecents,
      recordRecent,
      resetSelection,
      onClose,
    }),
    [clearRecents, dispatch, language, onClose, recordRecent, resetSelection, runVaultExport, setLanguage, settings.highContrast, settings.reducedMotion, updateSetting],
  );

  const handleSelect = useCallback((item: PaletteDisplayItem) => {
    if (item.kind === 'ACTION' && item.actionId) {
      actionHandlers[item.actionId]();
      return;
    }
    if (!item.link) return;
    if (item.kind === 'NAV') recordRecent(item.id);
    focusModeRef.current = item.isCurrent ? 'restore' : 'destination';
    if (!item.isCurrent) navigate(item.link);
    onClose();
  }, [actionHandlers, focusModeRef, navigate, onClose, recordRecent]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const next = nextKeyboardIndex({
      key: event.key,
      current: safeSelectedIndex,
      total: flatResults.length,
      allowBoundaryKeys: query.length === 0,
    });
    if (next !== null) {
      event.preventDefault();
      setSelectedIndex(next);
      return;
    }
    if (event.key === 'Enter' && safeSelectedIndex >= 0 && flatResults[safeSelectedIndex]) {
      event.preventDefault();
      handleSelect(flatResults[safeSelectedIndex]);
    }
  }, [flatResults, handleSelect, query.length, safeSelectedIndex]);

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
}
