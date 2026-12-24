import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MEDIA_ITEMS } from '../constants';
import { ONLINE_FORMATS } from '../data/onlineFormats';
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
  executeContextualCommand,
  toPaletteCommand,
  useContextualCommands,
} from '../utils/contextualCommands';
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
  readonly contextualCommands: readonly PaletteCommand[];
  readonly navCommands: readonly PaletteCommand[];
  readonly actionCommands: readonly PaletteCommand[];
  readonly recentIds: readonly string[];
  readonly retrievalItems: readonly PaletteDisplayItem[];
}

function buildEmptyQueryGroups({
  contextualCommands,
  navCommands,
  actionCommands,
  recentIds,
}: Pick<BuildGroupsInput, 'contextualCommands' | 'navCommands' | 'actionCommands' | 'recentIds'>): PaletteGroup[] {
  const commandMap = new Map([...navCommands, ...actionCommands].map((c) => [c.id, c]));
  const recentItems = recentIds
    .map((id) => commandMap.get(id))
    .filter((c): c is PaletteCommand => Boolean(c))
    .map((c) => commandToDisplayItem(c, true));
  const groups: PaletteGroup[] = [];
  if (contextualCommands.length > 0) groups.push({ id: 'CONTEXT', items: contextualCommands.map((c) => commandToDisplayItem(c)) });
  if (recentItems.length > 0) groups.push({ id: 'RECENT', items: recentItems });
  groups.push({ id: 'NAVIGATION', items: navCommands.map((c) => commandToDisplayItem(c)) });
  groups.push({ id: 'COMMANDS', items: actionCommands.map((c) => commandToDisplayItem(c)) });
  return groups;
}

function buildCommandModeGroups(
  rawQuery: string,
  contextualCommands: readonly PaletteCommand[],
  actionCommands: readonly PaletteCommand[],
): PaletteGroup[] {
  const groups: PaletteGroup[] = [];
  const matchedContext = rankCommands({ commands: contextualCommands, rawQuery }).map((c) => commandToDisplayItem(c));
  const matchedActions = rankCommands({ commands: actionCommands, rawQuery }).map((c) => commandToDisplayItem(c));
  if (matchedContext.length > 0) groups.push({ id: 'CONTEXT', items: matchedContext });
  if (matchedActions.length > 0) groups.push({ id: 'COMMANDS', items: matchedActions });
  return groups;
}

function buildPaletteGroups(input: BuildGroupsInput): PaletteGroup[] {
  const { query, contextualCommands, navCommands, actionCommands, recentIds, retrievalItems } = input;
  if (isCommandModeQuery(query)) {
    return buildCommandModeGroups(stripCommandPrefix(query), contextualCommands, actionCommands);
  }
  const trimmed = query.trim();
  if (!trimmed) return buildEmptyQueryGroups({ contextualCommands, navCommands, actionCommands, recentIds });

  const matchedContext = rankCommands({ commands: contextualCommands, rawQuery: trimmed }).slice(0, 5).map((c) => commandToDisplayItem(c));
  const matchedNav = rankCommands({ commands: navCommands, rawQuery: trimmed }).slice(0, 8).map((c) => commandToDisplayItem(c));
  const matchedActions = rankCommands({ commands: actionCommands, rawQuery: trimmed }).slice(0, 6).map((c) => commandToDisplayItem(c));
  const groups: PaletteGroup[] = [];
  if (matchedContext.length > 0) groups.push({ id: 'CONTEXT', items: matchedContext });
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

function normalizePathname(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

function isUsableFocusTarget(element: HTMLElement | null): element is HTMLElement {
  return Boolean(element?.isConnected && element !== document.body && element !== document.documentElement);
}

const NON_TEXT_INPUT_TYPES = new Set([
  'button', 'checkbox', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit',
]);

function isTextEntryControl(element: HTMLElement): boolean {
  if (element.isContentEditable) return true;
  if (element instanceof HTMLTextAreaElement) return true;
  return element instanceof HTMLInputElement && !NON_TEXT_INPUT_TYPES.has(element.type);
}

function isCoarsePointerDevice(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse), (hover: none)').matches;
}

function restoreUsableFocus(previous: HTMLElement | null): void {
  const skipTextEntry = isCoarsePointerDevice() && previous !== null && isTextEntryControl(previous);
  if (isUsableFocusTarget(previous) && !skipTextEntry) {
    previous.focus();
    return;
  }
  const fallback = document.querySelector<HTMLElement>(
    '[data-command-palette-trigger="true"], [aria-controls="mobile-nav-sheet"], #main-content',
  );
  fallback?.focus();
}

let pendingDestinationFocusFrame: number | null = null;

function cancelPendingDestinationFocus(): void {
  if (pendingDestinationFocusFrame !== null) {
    cancelAnimationFrame(pendingDestinationFocusFrame);
    pendingDestinationFocusFrame = null;
  }
}

function focusDestinationMain(): void {
  cancelPendingDestinationFocus();
  pendingDestinationFocusFrame = requestAnimationFrame(() => {
    pendingDestinationFocusFrame = null;
    if (document.querySelector('[data-omnisearch-dialog="true"]')) return;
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
    cancelPendingDestinationFocus();
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    focusModeRef.current = 'restore';
    // Focus the non-editable dialog container so virtual keyboards do not auto-popup on open.
    dialogRef.current?.focus({ preventScroll: true });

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

interface VaultExportOptions {
  readonly isOpen: boolean;
  readonly exportData: () => Promise<void>;
  readonly recordRecent: (commandId: string) => void;
  readonly onClose: () => void;
  readonly errorLabel: string;
}

function useVaultQuickExport({ isOpen, exportData, recordRecent, onClose, errorLabel }: VaultExportOptions) {
  const [isExporting, setIsExporting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const activeSessionRef = useRef(isOpen);

  useEffect(() => {
    activeSessionRef.current = isOpen;
    return () => {
      activeSessionRef.current = false;
    };
  }, [isOpen]);

  const clearError = useCallback(() => setActionError(null), []);

  const runVaultExport = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    setActionError(null);
    try {
      await exportData();
      recordRecent('act-export');
      if (activeSessionRef.current) onClose();
    } catch {
      if (activeSessionRef.current) setActionError(errorLabel);
    } finally {
      if (activeSessionRef.current) setIsExporting(false);
    }
  }, [errorLabel, exportData, isExporting, onClose, recordRecent]);

  return { isExporting, actionError, clearError, runVaultExport };
}

interface PaletteResultsInput {
  readonly query: string;
  readonly pathname: string;
  readonly recentIds: readonly string[];
}

function usePaletteResults({ query, pathname, recentIds }: PaletteResultsInput) {
  const { language } = useLanguage();
  const { settings } = useSettings();
  const { t } = useTranslation();
  const theories = useAppSelector(selectAllTheories);
  const rawContextual = useContextualCommands();

  const commandCtx = useMemo(() => ({
    t,
    language,
    pathname,
    appearancePreference: settings.appearancePreference,
    highContrast: settings.highContrast,
    reducedMotion: settings.reducedMotion,
    hasRecents: recentIds.length > 0,
  }), [t, language, pathname, settings.appearancePreference, settings.highContrast, settings.reducedMotion, recentIds.length]);

  const contextualCommands = useMemo(() => rawContextual.map(toPaletteCommand), [rawContextual]);
  const navCommands = useMemo(() => buildNavigationCommands(commandCtx), [commandCtx]);
  const actionCommands = useMemo(() => buildSystemActionCommands(commandCtx), [commandCtx]);

  const retrievalItems = useMemo<PaletteDisplayItem[]>(() => {
    const trimmed = query.trim();
    if (!trimmed || isCommandModeQuery(query)) return [];
    const retrievalIndex = getCachedRetrievalIndex({ language, theories, authors: AUTHORS_FULL, media: MEDIA_ITEMS, formats: ONLINE_FORMATS });
    return retrievalIndex.search(trimmed, { limit: 16, includeExcerpts: false }).hits.map(retrievalHitToDisplayItem);
  }, [query, language, theories]);

  const groups = useMemo(
    () => buildPaletteGroups({ query, contextualCommands, navCommands, actionCommands, recentIds, retrievalItems }),
    [query, contextualCommands, navCommands, actionCommands, recentIds, retrievalItems],
  );
  const flatResults = useMemo(() => groups.flatMap((group) => group.items), [groups]);

  return { groups, flatResults, t };
}

interface KeyboardOptions {
  readonly queryLength: number;
  readonly safeSelectedIndex: number;
  readonly flatResults: readonly PaletteDisplayItem[];
  readonly setSelectedIndex: (index: number) => void;
  readonly onSelect: (item: PaletteDisplayItem) => void;
}

function usePaletteKeyboard({ queryLength, safeSelectedIndex, flatResults, setSelectedIndex, onSelect }: KeyboardOptions) {
  return useCallback((event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const next = nextKeyboardIndex({
      key: event.key,
      current: safeSelectedIndex,
      total: flatResults.length,
      allowBoundaryKeys: queryLength === 0,
    });
    if (next !== null) {
      event.preventDefault();
      setSelectedIndex(next);
      return;
    }
    const activeItem = safeSelectedIndex >= 0 ? flatResults[safeSelectedIndex] : undefined;
    if (event.key === 'Enter' && activeItem) {
      event.preventDefault();
      onSelect(activeItem);
    }
  }, [flatResults, onSelect, queryLength, safeSelectedIndex, setSelectedIndex]);
}

function isPrintableKeyEvent(event: React.KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey) return false;
  if (event.altKey) return false;
  return event.key.length === 1;
}

interface DialogKeyboardOptions {
  readonly inputRef: React.RefObject<HTMLInputElement | null>;
  readonly query: string;
  readonly handleInputKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  readonly handleQueryChange: (value: string) => void;
}

function useDialogKeyboard({
  inputRef,
  query,
  handleInputKeyDown,
  handleQueryChange,
}: DialogKeyboardOptions) {
  return useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target === inputRef.current || event.target instanceof HTMLButtonElement) return;
    if (event.nativeEvent.isComposing) return;
    if (isPrintableKeyEvent(event)) {
      event.preventDefault();
      inputRef.current?.focus();
      handleQueryChange(`${query}${event.key}`);
      return;
    }
    handleInputKeyDown(event as unknown as React.KeyboardEvent<HTMLInputElement>);
  }, [handleInputKeyDown, handleQueryChange, inputRef, query]);
}

interface SelectItemDeps {
  readonly actionHandlers: Record<SystemActionId, () => void>;
  readonly recordRecent: (commandId: string) => void;
  readonly pathname: string;
  readonly focusModeRef: React.RefObject<'restore' | 'destination'>;
  readonly navigate: ReturnType<typeof useNavigate>;
  readonly onClose: () => void;
}

function selectPaletteItem(item: PaletteDisplayItem, deps: SelectItemDeps): void {
  if (item.isContextual) {
    deps.focusModeRef.current = item.navigates ? 'destination' : 'restore';
    executeContextualCommand(item.id);
    deps.onClose();
    return;
  }
  if (item.kind === 'ACTION' && item.actionId) {
    deps.actionHandlers[item.actionId]();
    return;
  }
  if (!item.link) return;
  if (item.kind === 'NAV') deps.recordRecent(item.id);
  const isExactPage = item.link === normalizePathname(deps.pathname);
  deps.focusModeRef.current = isExactPage ? 'restore' : 'destination';
  if (!isExactPage) deps.navigate(item.link);
  deps.onClose();
}

export function useCommandPalette(isOpen: boolean, onClose: () => void) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { dialogRef, inputRef, focusModeRef } = usePaletteFocusLifecycle(isOpen, onClose);
  const { recentIds, recordRecent, clearRecents } = useSyncedRecents();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { language, setLanguage } = useLanguage();
  const { settings, updateSetting, exportData } = useSettings();
  const dispatch = useAppDispatch();

  const { groups, flatResults, t } = usePaletteResults({ query, pathname, recentIds });
  const safeSelectedIndex = flatResults.length > 0 ? Math.min(selectedIndex, flatResults.length - 1) : -1;
  const resetSelection = useCallback(() => setSelectedIndex(0), []);
  const { isExporting, actionError, clearError, runVaultExport } = useVaultQuickExport({
    isOpen, exportData, recordRecent, onClose, errorLabel: t('search.status.exportError'),
  });

  const handleQueryChange = useCallback((value: string) => {
    setQuery(value);
    setSelectedIndex(0);
    clearError();
  }, [clearError]);

  const actionHandlers = useMemo(() => createSystemActionHandlers({
    language, setLanguage, dispatch, updateSetting,
    highContrast: settings.highContrast, reducedMotion: settings.reducedMotion,
    runVaultExport, clearRecents, recordRecent, resetSelection, onClose,
  }), [clearRecents, dispatch, language, onClose, recordRecent, resetSelection, runVaultExport, setLanguage, settings.highContrast, settings.reducedMotion, updateSetting]);

  const handleSelect = useCallback(
    (item: PaletteDisplayItem) => selectPaletteItem(item, { actionHandlers, recordRecent, pathname, focusModeRef, navigate, onClose }),
    [actionHandlers, focusModeRef, navigate, onClose, pathname, recordRecent],
  );
  const handleKeyDown = usePaletteKeyboard({
    queryLength: query.length, safeSelectedIndex, flatResults, setSelectedIndex, onSelect: handleSelect,
  });
  const handleDialogKeyDown = useDialogKeyboard({
    inputRef, query, handleInputKeyDown: handleKeyDown, handleQueryChange,
  });

  return {
    dialogRef, inputRef, query, highlightQuery: stripCommandPrefix(query), groups, flatResults,
    safeSelectedIndex, setSelectedIndex, isExporting, actionError,
    handleQueryChange, handleSelect, handleKeyDown, handleDialogKeyDown, t,
  };
}
