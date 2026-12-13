import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { DatabaseManager } from '@/components/DatabaseManager';
import { VAULT_OVERLAY_MEDIA_QUERY, VAULT_SPLIT_SCROLL_MEDIA_QUERY } from '@/utils/vaultRecords';
import { ToastProvider } from '@/contexts/ToastContext';
import settingsReducer from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';
import enVault from '@/locales/en/vault.json';
import deVault from '@/locales/de/vault.json';
import enList from '@/locales/en/list.json';
import deList from '@/locales/de/list.json';
import enSatire from '@/locales/en/satire.json';
import { dbService } from '@/services/dbService';

const ANALYSIS_RECORD = {
  id: 'analysis-1',
  title: 'Hollow Moon Analysis',
  timestamp: 1_765_000_000_000,
  language: 'en' as const,
  data: {
    id: 'hollow-moon',
    fullDescription: 'Seismic data from Apollo missions confirms a dense silicate mantle and core.',
    originStory: '1970 speculative article.',
    modernRelevance: 'Recurring online trope.',
    debunkingPoints: ['Apollo lunar laser ranging and seismometers'],
    scientificConsensus: 'Solid planetary body.',
    sources: [],
  },
};

const SATIRE_RECORD = {
  id: 'satire-1',
  title: 'Operation Pigeon Mesh',
  content: 'A clearly fictional satire specimen for testing.',
  fictional: true as const,
  timestamp: 1_765_000_000_000,
  params: { subject: 'CATS', archetype: 'CYBER', paranoia: 75, format: 'LEAK', origin: 'specimen' as const },
};

vi.mock('@/services/dbService', () => ({
  dbService: {
    getStorageStats: vi.fn(),
    getAll: vi.fn(),
    deleteBatch: vi.fn(),
    put: vi.fn(),
    exportFullDatabase: vi.fn(),
  },
}));

const renderVault = async (language: 'en' | 'de') => {
  await i18n.changeLanguage(language);
  const store = configureStore({ reducer: { ui: uiReducer, settings: settingsReducer } });
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <ToastProvider>
          <DatabaseManager />
        </ToastProvider>
      </MemoryRouter>
    </Provider>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(dbService.getStorageStats).mockResolvedValue({
    usageBytes: 2048,
    recordCounts: { analyses: 0, media_analyses: 0, chats: 0, satires: 1, app_state: 0, blob_storage: 0 },
    totalRecords: 1,
    encrypted: true,
    compressionRatio: 1,
  });
  vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
    storeName === 'satires' ? [SATIRE_RECORD] : [],
  );
  vi.mocked(dbService.put).mockResolvedValue(undefined);
  vi.mocked(dbService.deleteBatch).mockResolvedValue(undefined);
});

afterEach(cleanup);

describe('DatabaseManager (The Vault #381)', () => {
  it('renders localized bank tabs, disables Delete when nothing is selected, and closes inspector without calling history.back()', async () => {
    const historyBackSpy = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    await renderVault('en');

    const tablist = screen.getByRole('tablist', { name: enVault.directory });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    expect(tabs[0]).toHaveAttribute('aria-controls', 'vault-panel-analyses');
    expect(tabs[1]).not.toHaveAttribute('aria-controls');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'vault-tab-analyses');

    const deleteBtn = screen.getByRole('button', { name: enVault.purge });
    expect(deleteBtn).toBeDisabled();

    // Keyboard End key moves roving focus & active tab directly to Satire bank
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: 'End' });
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[3]).toHaveAttribute('tabindex', '0');
    expect(document.activeElement).toBe(tabs[3]);
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'vault-panel-satires');

    // Select the saved satire record
    const recordBtn = await screen.findByRole('button', { name: /^Operation Pigeon Mesh/ });
    fireEvent.click(recordBtn);

    // Inspector opens immediately (no fake 600ms decrypt overlay) with fictional satire stamp and resolved provenance
    expect(screen.getByText(enSatire.ui.fictionalStamp)).toBeInTheDocument();
    const metadataLine = screen.getByText(enSatire.ui.specimenOrigin, { exact: false });
    expect(metadataLine).toHaveTextContent(enSatire.legacySubjects.CATS);
    expect(screen.queryByText(/DECRYPTING_SHARD/i)).toBeNull();
    const closeInspector = screen.getByRole('button', { name: enVault.closePanel });
    expect(closeInspector.closest('[data-vault-inspector-panel]')).toHaveClass('xl:w-[380px]', '2xl:w-[450px]', 'xl:bg-[var(--dd-color-glass)]');
    expect(closeInspector).toHaveClass('xl:hidden');
    expect(screen.getByRole('button', { name: `${enVault.purge} (1)` })).toBeEnabled();

    // Unchecking the explicit checkbox disables Delete Selected even while the record stays open in the inspector
    const toggleCheckbox = screen.getByRole('button', {
      name: `Toggle selection for ${SATIRE_RECORD.title}`,
    });
    expect(toggleCheckbox).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggleCheckbox);
    expect(toggleCheckbox).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: enVault.purge })).toBeDisabled();
    expect(screen.getByText(enSatire.ui.fictionalStamp)).toBeInTheDocument();

    // Mobile close button closes the inspector in-place instead of calling window.history.back()
    fireEvent.click(screen.getByRole('button', { name: enVault.closePanel }));
    expect(historyBackSpy).not.toHaveBeenCalled();
    expect(screen.getByText(enVault.awaiting)).toBeInTheDocument();
    historyBackSpy.mockRestore();
  });

  it('renders German localization across Vault banks, empty state, and controls', async () => {
    await renderVault('de');
    expect(screen.getByRole('tablist', { name: deVault.directory })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(deVault.empty)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: deVault.export })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(deVault.searchPlaceholder)).toBeInTheDocument();
  });

  it('shows nested analysis text, preserves record IDs, and manages responsive inspector focus', async () => {
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
      storeName === 'analyses' ? [ANALYSIS_RECORD] : [],
    );
    const originalMatchMedia = window.matchMedia;
    const dialogPrototype = HTMLDialogElement.prototype;
    const originalDialogMethods = { showModal: dialogPrototype.showModal, close: dialogPrototype.close };
    Object.assign(dialogPrototype, {
      showModal(this: HTMLDialogElement) { this.open = true; },
      close(this: HTMLDialogElement) { this.open = false; },
    });
    let viewportWidth = 1024;
    const changeListeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      get matches() { return query === VAULT_OVERLAY_MEDIA_QUERY && viewportWidth < 1280; },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_event: string, callback: EventListenerOrEventListenerObject) => {
        if (typeof callback === 'function') changeListeners.add(() => callback(new Event('change')));
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      await renderVault('en');
      const recordBtn = await screen.findByRole('button', { name: /^Hollow Moon Analysis/ });
      const tablist = screen.getByRole('tablist', { name: enVault.directory });
      const search = screen.getByPlaceholderText(enVault.searchPlaceholder);
      fireEvent.click(recordBtn);

      // Nested StoredAnalysis.data.fullDescription is rendered in Visual mode
      expect(await screen.findByText(ANALYSIS_RECORD.data.fullDescription)).toBeInTheDocument();

      // Mobile/compact inspector moves keyboard focus to the Close button on open
      const closeBtn = screen.getByRole('button', { name: enVault.closePanel });
      expect(document.activeElement).toBe(closeBtn);
      expect(tablist.closest('[inert]')).not.toBeNull();
      expect(search.closest('[inert]')).not.toBeNull();
      expect(screen.getByRole('dialog')).toHaveClass('bg-[var(--dd-color-surface)]');
      fireEvent.click(screen.getByRole('button', { name: enVault.source }));
      screen.getByLabelText(enVault.jsonEditorLabel).focus();

      act(() => {
        viewportWidth = 1280;
        changeListeners.forEach((notify) => notify());
      });
      await waitFor(() => {
        expect(tablist.closest('[inert]')).toBeNull();
        expect(search.closest('[inert]')).toBeNull();
        expect(screen.getByLabelText(enVault.jsonEditorLabel)).toHaveFocus();
      });

      act(() => {
        viewportWidth = 1024;
        changeListeners.forEach((notify) => notify());
      });
      await waitFor(() => expect(tablist.closest('[inert]')).not.toBeNull());

      // Editing JSON with a mutated ID still writes back under the original primary key
      fireEvent.click(screen.getByRole('button', { name: enVault.modify }));
      const editor = screen.getByLabelText(enVault.jsonEditorLabel);
      const notice = within(screen.getByRole('dialog')).getByRole('status');
      const save = screen.getByRole('button', { name: enVault.commit });
      fireEvent.change(editor, { target: { value: '{' } });
      fireEvent.click(save);
      expect(notice).toHaveTextContent(enVault.invalidJsonToast);
      expect(dbService.put).not.toHaveBeenCalled();

      const draft = JSON.stringify({ ...ANALYSIS_RECORD, id: 'mutated-id', title: 'Updated Title' });
      fireEvent.change(editor, { target: { value: draft } });
      vi.mocked(dbService.put).mockRejectedValueOnce(new Error('Synthetic storage error'));
      await act(async () => { fireEvent.click(save); });
      await waitFor(() => expect(notice).toHaveTextContent(enVault.saveFailed));
      expect(editor).toHaveValue(draft);

      await act(async () => { fireEvent.click(save); });
      await waitFor(() => expect(notice).toHaveTextContent(enVault.savedToast));
      await waitFor(() =>
        expect(dbService.put).toHaveBeenCalledWith(
          'analyses',
          expect.objectContaining({ id: ANALYSIS_RECORD.id, title: 'Updated Title' }),
        ),
      );

      // Closing mobile inspector restores keyboard focus to the triggering record button
      fireEvent.click(screen.getByRole('button', { name: enVault.closePanel }));
      expect(document.activeElement).toBe(recordBtn);
    } finally {
      cleanup();
      Object.assign(dialogPrototype, originalDialogMethods);
      window.matchMedia = originalMatchMedia;
    }
  });

  it.each([
    ['de', deVault, deList],
    ['en', enVault, enList],
  ] as const)('batches >12 Vault records incrementally via CollectionFooter, reports rendered/total index, and resets on search/tab change (%s) (#472)', async (language, vaultTexts, listTexts) => {
    const manyAnalyses = Array.from({ length: 15 }, (_, idx) => ({
      ...ANALYSIS_RECORD,
      id: `analysis-batch-${String(idx + 1).padStart(2, '0')}`,
      title: `Batch Vault Analysis ${String(idx + 1).padStart(2, '0')}`,
      timestamp: 1_765_000_000_000 + idx * 1000,
    }));
    const manySatires = Array.from({ length: 14 }, (_, idx) => ({
      ...SATIRE_RECORD,
      id: `satire-batch-${String(idx + 1).padStart(2, '0')}`,
      title: `Batch Vault Satire ${String(idx + 1).padStart(2, '0')}`,
      timestamp: 1_765_000_000_000 + idx * 1000,
    }));
    vi.mocked(dbService.getStorageStats).mockResolvedValue({
      usageBytes: 16384,
      recordCounts: { analyses: 15, media_analyses: 0, chats: 0, satires: 14, app_state: 0, blob_storage: 0 },
      totalRecords: 29,
      encrypted: true,
      compressionRatio: 1,
    });
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) => {
      if (storeName === 'analyses') return manyAnalyses;
      if (storeName === 'satires') return manySatires;
      return [];
    });

    await renderVault(language);

    await waitFor(() => {
      expect(screen.getByTestId('vault-index-count')).toHaveTextContent('12 / 15');
    });
    expect(screen.getAllByRole('button', { name: /^Batch Vault Analysis/ })).toHaveLength(12);

    // Load More appends remaining records and shows Back to top
    fireEvent.click(screen.getByRole('button', { name: vaultTexts.loadMore }));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /^Batch Vault Analysis/ })).toHaveLength(15);
    });
    expect(screen.getByTestId('vault-index-count')).toHaveTextContent(/^15$/);
    expect(screen.getByRole('button', { name: listTexts.continuous.backToTop })).toBeInTheDocument();

    // Filtering resets batch and exposes 44px clear-search control
    const searchInput = screen.getByLabelText(vaultTexts.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: 'Batch Vault Analysis' } });
    expect(screen.getByTestId('vault-index-count')).toHaveTextContent('12 / 15');
    const clearBtn = screen.getByRole('button', { name: vaultTexts.clearSearch });
    expect(clearBtn.className).toContain('min-h-11');
    expect(clearBtn.className).toContain('min-w-11');
    clearBtn.focus();
    fireEvent.click(clearBtn);
    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();

    // Switching to another bank resets visible batch back to 12
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(vaultTexts.tabs.satires) }));
    await waitFor(() => {
      expect(screen.getByTestId('vault-index-count')).toHaveTextContent('12 / 14');
    });
    expect(screen.getAllByRole('button', { name: /^Batch Vault Satire/ })).toHaveLength(12);
  });

  it('targets #route-scroll-container on mobile (< md) and the inner Vault pane on desktop (>= md) for auto-load and Back to top (#472)', async () => {
    const manyAnalyses = Array.from({ length: 16 }, (_, idx) => ({
      ...ANALYSIS_RECORD,
      id: `analysis-scroll-${String(idx + 1).padStart(2, '0')}`,
      title: `Scroll Vault Analysis ${String(idx + 1).padStart(2, '0')}`,
      timestamp: 1_765_000_000_000 + idx * 1000,
    }));
    vi.mocked(dbService.getStorageStats).mockResolvedValue({
      usageBytes: 16384,
      recordCounts: { analyses: 16, media_analyses: 0, chats: 0, satires: 0, app_state: 0, blob_storage: 0 },
      totalRecords: 16,
      encrypted: true,
      compressionRatio: 1,
    });
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
      storeName === 'analyses' ? manyAnalyses : [],
    );

    let now = 6000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const originalMatchMedia = window.matchMedia;
    let isDesktop = false;
    const changeListeners = new Set<() => void>();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      get matches() { return query === VAULT_SPLIT_SCROLL_MEDIA_QUERY && isDesktop; },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_event: string, callback: EventListenerOrEventListenerObject) => {
        if (typeof callback === 'function') changeListeners.add(() => callback(new Event('change')));
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const main = document.createElement('main');
    main.id = 'main-content';
    main.tabIndex = -1;
    const routeContainer = document.createElement('div');
    routeContainer.id = 'route-scroll-container';
    let routeScrollTop = 0;
    Object.defineProperty(routeContainer, 'scrollTop', {
      configurable: true,
      get: () => routeScrollTop,
      set: (val: number) => { routeScrollTop = val; },
    });
    Object.defineProperty(routeContainer, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(routeContainer, 'scrollHeight', { configurable: true, value: 1800 });
    const routeScrollTo = vi.fn((options?: ScrollToOptions) => { routeScrollTop = options?.top ?? 0; });
    Object.defineProperty(routeContainer, 'scrollTo', { configurable: true, value: routeScrollTo });
    main.appendChild(routeContainer);
    document.body.appendChild(main);

    try {
      await i18n.changeLanguage('en');
      const store = configureStore({ reducer: { ui: uiReducer, settings: settingsReducer } });
      render(
        <Provider store={store}>
          <MemoryRouter>
            <ToastProvider>
              <DatabaseManager />
            </ToastProvider>
          </MemoryRouter>
        </Provider>,
        { container: routeContainer },
      );

      await waitFor(() => {
        expect(screen.getByTestId('vault-index-count')).toHaveTextContent('12 / 16');
      });
      // Flush CollectionFooter's passive scroll-listener effect before dispatching wheel/scroll events
      await act(async () => {
        await Promise.resolve();
      });

      const innerPane = screen.getByTestId('vault-scroll-container');
      expect(innerPane).not.toHaveAttribute('tabindex');
      const innerScrollTo = vi.fn();
      Object.defineProperty(innerPane, 'scrollTo', { configurable: true, value: innerScrollTo });

      // Mobile (< md): scrolling #route-scroll-container auto-advances and Back to top scrolls routeContainer
      fireEvent.wheel(routeContainer, { deltaY: 120 });
      now += 16;
      routeScrollTop = 1150;
      fireEvent.scroll(routeContainer);

      await waitFor(() => {
        expect(screen.getByTestId('vault-index-count')).toHaveTextContent(/^16$/);
      });
      fireEvent.click(screen.getByRole('button', { name: enList.continuous.backToTop }));
      expect(routeScrollTo).toHaveBeenCalledTimes(1);
      expect(innerScrollTo).not.toHaveBeenCalled();

      // Switch to desktop (>= md): inner pane becomes focusable split scroll target
      Object.defineProperty(innerPane, 'clientHeight', { configurable: true, value: 400 });
      Object.defineProperty(innerPane, 'scrollHeight', { configurable: true, value: 1400 });
      act(() => {
        isDesktop = true;
        changeListeners.forEach((notify) => notify());
      });
      await waitFor(() => {
        expect(innerPane).toHaveAttribute('tabindex', '-1');
      });
      fireEvent.click(screen.getByRole('button', { name: enList.continuous.backToTop }));
      expect(innerScrollTo).toHaveBeenCalledTimes(1);
      expect(innerPane).toHaveFocus();
    } finally {
      cleanup();
      document.body.innerHTML = '';
      window.matchMedia = originalMatchMedia;
      vi.restoreAllMocks();
    }
  });

  const SECOND_ANALYSIS = {
    ...ANALYSIS_RECORD,
    id: 'analysis-2',
    title: 'Second Vault Analysis Record With Long Descriptive Heading',
    timestamp: 1_765_000_010_000,
  };

  it.each([
    ['de', deVault],
    ['en', enVault],
  ] as const)('provides 44px bulk selection targets and preserves hidden selections across search filters (%s) (#381)', async (language, texts) => {
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
      storeName === 'analyses' ? [ANALYSIS_RECORD, SECOND_ANALYSIS] : [],
    );

    await renderVault(language);
    await screen.findByRole('button', { name: /^Hollow Moon Analysis/ });

    const firstCheckbox = screen.getByRole('button', {
      name: texts.toggleSelect.replace('{{title}}', ANALYSIS_RECORD.title),
    });
    expect(firstCheckbox.className).toContain('min-h-11');
    expect(firstCheckbox.className).toContain('min-w-11');

    // Select first record, filter to hide it, then select visible: both remain selected
    fireEvent.click(firstCheckbox);
    expect(screen.getByRole('button', { name: `${texts.purge} (1)` })).toBeEnabled();

    const searchInput = screen.getByLabelText(texts.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: 'Second Vault' } });
    const bulkBtn = screen.getByRole('button', { name: texts.selectVisible });
    expect(bulkBtn.className).toContain('min-h-11');
    fireEvent.click(bulkBtn);
    expect(screen.getByRole('button', { name: `${texts.purge} (2)` })).toBeEnabled();

    // Deselecting visible removes only the visible record and preserves the hidden selection
    fireEvent.click(screen.getByRole('button', { name: texts.deselectVisible }));
    expect(screen.getByRole('button', { name: `${texts.purge} (1)` })).toBeEnabled();
  });

  it.each([
    ['de', deVault],
    ['en', enVault],
  ] as const)('normalizes search queries consistently and separates empty search from empty bank (%s) (#381)', async (language, texts) => {
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
      storeName === 'analyses' ? [ANALYSIS_RECORD, SECOND_ANALYSIS] : [],
    );

    await renderVault(language);
    await screen.findByRole('button', { name: /^Hollow Moon Analysis/ });

    const searchInput = screen.getByLabelText(texts.searchPlaceholder);

    // Whitespace-only input keeps populated bank visible (never shows empty bank)
    fireEvent.change(searchInput, { target: { value: '   ' } });
    expect(screen.getByRole('button', { name: /^Hollow Moon Analysis/ })).toBeInTheDocument();
    expect(screen.queryByText(texts.empty)).toBeNull();

    // Padded query matches trimmed title
    fireEvent.change(searchInput, { target: { value: '  Hollow Moon Analysis  ' } });
    expect(screen.getByRole('button', { name: /^Hollow Moon Analysis/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Second Vault Analysis/ })).toBeNull();

    // Unmatched query displays distinct search EmptyState with trimmed query and Clear search recovery
    fireEvent.change(searchInput, { target: { value: '  nonexistent-query-xyz  ' } });
    expect(screen.getByText(texts.noSearchMatches)).toBeInTheDocument();
    expect(screen.getByText(texts.noSearchMatchesDesc.replace('{{query}}', 'nonexistent-query-xyz'))).toBeInTheDocument();
    expect(screen.queryByText(texts.empty)).toBeNull();

    const emptyClearBtn = screen.getAllByRole('button', { name: texts.clearSearch }).at(-1) as HTMLButtonElement;
    fireEvent.click(emptyClearBtn);
    expect(screen.getByRole('button', { name: /^Hollow Moon Analysis/ })).toBeInTheDocument();
  });

  it.each(['de', 'en'] as const)('applies motion-reduce guards and avoids artificial inspector title clipping (%s) (#381)', async (language) => {
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
      storeName === 'analyses' ? [ANALYSIS_RECORD] : [],
    );

    await renderVault(language);
    const cardBtn = await screen.findByRole('button', { name: /^Hollow Moon Analysis/ });
    fireEvent.click(cardBtn);

    const inspectorPanel = document.querySelector('[data-vault-inspector-panel]') as HTMLElement;
    expect(inspectorPanel.className).toContain('motion-reduce:animate-none');
    expect(inspectorPanel.className.split(/\s+/)).not.toContain('relative');
    const titleEl = document.getElementById('vault-inspector-title') as HTMLElement;
    expect(titleEl.className).not.toContain('max-w-[150px]');
  });

  it.each([
    ['de', deVault],
    ['en', enVault],
  ] as const)('protects unsaved inspector edits and preserves active focus when discard is declined (%s) (#381)', async (language, texts) => {
    vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
      storeName === 'analyses' ? [ANALYSIS_RECORD, SECOND_ANALYSIS] : [],
    );
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const originalMatchMedia = window.matchMedia;
    const dialogPrototype = HTMLDialogElement.prototype;
    const originalDialogMethods = { showModal: dialogPrototype.showModal, close: dialogPrototype.close };
    Object.assign(dialogPrototype, {
      showModal(this: HTMLDialogElement) { this.open = true; },
      close(this: HTMLDialogElement) { this.open = false; },
    });
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === VAULT_OVERLAY_MEDIA_QUERY,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      await renderVault(language);
      const firstCardBtn = await screen.findByRole('button', { name: /^Hollow Moon Analysis/ });
      fireEvent.click(firstCardBtn);

      // Enter edit mode: Visual tab disabled, dirty edits trigger Unsaved badge & header status
      fireEvent.click(screen.getByRole('button', { name: texts.modify }));
      expect(screen.getByRole('button', { name: texts.visual })).toBeDisabled();
      const editor = screen.getByLabelText(texts.jsonEditorLabel);
      fireEvent.change(editor, { target: { value: '{"title":"Draft Edit"}' } });
      expect(screen.getByText(texts.unsavedBadge)).toBeInTheDocument();
      expect(screen.getByText(texts.unsavedChanges)).toBeInTheDocument();

      // Declining Cancel edit keeps draft intact
      fireEvent.click(screen.getByRole('button', { name: texts.cancelEdit }));
      expect(confirmSpy).toHaveBeenCalledWith(texts.confirmDiscard);
      expect(editor).toHaveValue('{"title":"Draft Edit"}');

      // Declining record switch keeps draft intact and does not corrupt trigger focus ref
      const secondCardBtn = screen.getByRole('button', { name: /^Second Vault Analysis/ });
      fireEvent.click(secondCardBtn);
      expect(confirmSpy).toHaveBeenCalledTimes(2);
      expect(editor).toHaveValue('{"title":"Draft Edit"}');

      // Declining keyboard bank-tab navigation keeps focus on the active bank tab
      const analysesTab = screen.getByRole('tab', { name: (name) => name.includes(texts.tabs.analyses) });
      analysesTab.focus();
      fireEvent.keyDown(analysesTab, { key: 'ArrowRight' });
      expect(confirmSpy).toHaveBeenCalledTimes(3);
      expect(document.activeElement).toBe(analysesTab);
      expect(analysesTab).toHaveAttribute('aria-selected', 'true');

      // Confirming Cancel edit exits cleanly without writing to dbService
      confirmSpy.mockReturnValueOnce(true);
      fireEvent.click(screen.getByRole('button', { name: texts.cancelEdit }));
      expect(screen.queryByText(texts.unsavedBadge)).toBeNull();
      expect(screen.getByRole('button', { name: texts.visual })).toBeEnabled();
      expect(dbService.put).not.toHaveBeenCalled();

      // Closing overlay inspector restores focus to the originally opened record (not the rejected switch target)
      fireEvent.click(screen.getByRole('button', { name: texts.closePanel }));
      expect(document.activeElement).toBe(firstCardBtn);
    } finally {
      Object.assign(dialogPrototype, originalDialogMethods);
      window.matchMedia = originalMatchMedia;
      confirmSpy.mockRestore();
    }
  });
});
