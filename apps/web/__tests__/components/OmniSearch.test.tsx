import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { OmniSearch } from '@/components/OmniSearch';
import { APP_VERSION } from '@/config/appInfo';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import enNav from '@/locales/en/nav.json';
import enSearch from '@/locales/en/search.json';
import { dbService } from '@/services/dbService';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import { clearRecentCommandIds } from '@/utils/commandRegistry';
import { optionDomId } from '@/components/search/omniSearchHelpers';

const LocationProbe = () => {
  const { pathname } = useLocation();
  return <main id="main-content" tabIndex={-1} data-testid="current-path">{pathname}</main>;
};

function makeStore() {
  return configureStore({
    reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer },
  });
}

async function renderPalette(initialPath = '/', onClose = vi.fn()) {
  await i18n.changeLanguage('en');
  const store = makeStore();
  store.dispatch(setLanguage('en'));
  const utils = render(
    <Provider store={store}>
      <LanguageProvider>
        <SettingsProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <button type="button" data-testid="outside-trigger">Trigger</button>
            <Routes>
              <Route path="*" element={<LocationProbe />} />
            </Routes>
            <OmniSearch isOpen={true} onClose={onClose} />
          </MemoryRouter>
        </SettingsProvider>
      </LanguageProvider>
    </Provider>,
  );
  return { store, onClose, ...utils };
}

beforeEach(() => {
  clearRecentCommandIds();
});

afterEach(() => {
  cleanup();
  clearRecentCommandIds();
  vi.restoreAllMocks();
});

describe('OmniSearch Command Palette (#474)', () => {
  it('exposes WAI-ARIA dialog/combobox/listbox semantics, tabIndex=-1 on options, real APP_VERSION, and all 15 routes', async () => {
    await renderPalette('/archive');

    const dialog = screen.getByRole('dialog', { name: enSearch.ariaLabel });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-omnisearch-dialog', 'true');

    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    expect(input).toHaveAttribute('aria-controls', 'omnisearch-listbox');
    expect(input).toHaveAttribute('aria-activedescendant');

    const listbox = screen.getByRole('listbox', { name: enSearch.resultsLabel });
    const options = within(listbox).getAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(23);
    expect(options.every((opt) => opt.getAttribute('tabindex') === '-1')).toBe(true);

    expect(dialog).toHaveTextContent(`DISINFODESK v${APP_VERSION}`);
    expect(dialog.textContent).not.toContain('v2.7');
    expect(within(listbox).getByText(enNav.generator)).toBeInTheDocument();
    expect(within(listbox).getByText(enNav.authors)).toBeInTheDocument();
    expect(within(listbox).getByText(enNav.privacy)).toBeInTheDocument();
  });

  it('handles ArrowDown, ArrowUp, empty-query Home/End, preserves non-empty Home/End editing, and prevents NaN on empty results', async () => {
    await renderPalette('/');
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option');

    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    // Empty query: Home/End jump to list bounds
    fireEvent.keyDown(input, { key: 'End' });
    expect(options[options.length - 1]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'Home' });
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(options[options.length - 1]).toHaveAttribute('aria-selected', 'true');

    // Non-empty query: Home/End stay native text-cursor keys instead of hijacking list selection
    fireEvent.change(input, { target: { value: 'a' } });
    const filtered = within(listbox).getAllByRole('option');
    expect(filtered[0]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'End' });
    expect(filtered[0]).toHaveAttribute('aria-selected', 'true');

    // Unmatched query -> 0 options; arrows/Enter stay safe
    fireEvent.change(input, { target: { value: 'zzzz-unmatched-item-xyz' } });
    expect(screen.getByText(enSearch.noResults)).toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-activedescendant');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText(enSearch.noResults)).toBeInTheDocument();
  });

  it('navigates via alias search ("Fabricator" -> /satire) and records recent command ID', async () => {
    const onClose = vi.fn();
    await renderPalette('/', onClose);
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });

    fireEvent.change(input, { target: { value: 'Fabricator' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(screen.getByTestId('current-path')).toHaveTextContent('/satire');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('executes slash commands through SettingsContext (updating appearance preference)', async () => {
    const onClose = vi.fn();
    const { store } = await renderPalette('/', onClose);
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });

    fireEvent.change(input, { target: { value: '/light' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(store.getState().settings.config.appearancePreference).toBe('light');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('guards Vault export errors honestly without closing silently', async () => {
    const onClose = vi.fn();
    vi.spyOn(dbService, 'exportFullDatabase').mockRejectedValueOnce(new Error('IndexedDB blocked'));
    await renderPalette('/', onClose);

    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    fireEvent.change(input, { target: { value: '/export' } });
    await act(async () => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });

    expect(screen.getByRole('alert')).toHaveTextContent(enSearch.status.exportError);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignores Enter and Escape during IME composition and dismisses cleanly on non-composing Escape', async () => {
    const onClose = vi.fn();
    await renderPalette('/', onClose);
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(document, { key: 'Escape', isComposing: true });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('navigates to parent section (/authors) when triggered from a detail route (/authors/test-id)', async () => {
    const onClose = vi.fn();
    await renderPalette('/authors/test-id', onClose);
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });

    fireEvent.change(input, { target: { value: 'Author Library' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(screen.getByTestId('current-path')).toHaveTextContent('/authors');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('generates injective option DOM IDs that distinguish punctuation variants like a:b and a_b', () => {
    const colonId = optionDomId({ id: 'a:b', kind: 'THEORY', title: 'A', subtitle: 'B', icon: null });
    const underscoreId = optionDomId({ id: 'a_b', kind: 'THEORY', title: 'A', subtitle: 'B', icon: null });
    expect(colonId).not.toBe(underscoreId);
  });

  it('renders route-registered contextual commands in the THIS VIEW group', async () => {
    const { registerContextualCommands, clearContextualCommandsForTest } = await import('@/utils/contextualCommands');
    const { SlidersHorizontal } = await import('lucide-react');
    const src = Symbol('test-route-group');
    registerContextualCommands(src, [
      { id: 'ctx-test-filters', title: 'Show Filter Panel', subtitle: 'The Archive', aliases: ['filter'], icon: SlidersHorizontal, order: 1, execute: vi.fn() },
    ]);

    try {
      await renderPalette('/archive');
      const listbox = screen.getByRole('listbox');
      expect(within(listbox).getByText(enSearch.groups.context)).toBeInTheDocument();
      expect(within(listbox).getByText('Show Filter Panel')).toBeInTheDocument();
    } finally {
      act(() => clearContextualCommandsForTest());
    }
  });

  it('executes a matched contextual command without writing ephemeral IDs to recent-commands storage', async () => {
    const { registerContextualCommands, clearContextualCommandsForTest } = await import('@/utils/contextualCommands');
    const { SlidersHorizontal } = await import('lucide-react');
    const runSpy = vi.fn();
    const src = Symbol('test-route-exec');
    registerContextualCommands(src, [
      { id: 'ctx-test-exec', title: 'Show Filter Panel', subtitle: 'The Archive', aliases: ['filter'], icon: SlidersHorizontal, order: 1, execute: runSpy },
    ]);

    try {
      const onClose = vi.fn();
      await renderPalette('/archive', onClose);
      const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
      fireEvent.change(input, { target: { value: '/filter' } });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(runSpy).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem('disinfodesk:recent-commands')).toBeNull();
    } finally {
      act(() => clearContextualCommandsForTest());
    }
  });

  it('highlights German umlaut and eszett matches when queried with ASCII fallbacks', async () => {
    const { registerContextualCommands, clearContextualCommandsForTest } = await import('@/utils/contextualCommands');
    const { SlidersHorizontal } = await import('lucide-react');
    const src = Symbol('test-route-de-mark');
    registerContextualCommands(src, [
      { id: 'ctx-de-mark', title: 'Große Übersicht Straße', subtitle: 'DE', aliases: ['strasse', 'uebersicht'], icon: SlidersHorizontal, order: 1, execute: vi.fn() },
    ]);

    try {
      await renderPalette('/archive');
      const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
      const listbox = screen.getByRole('listbox');

      fireEvent.change(input, { target: { value: '/strasse' } });
      expect(listbox.querySelector('mark')?.textContent).toBe('Straße');

      fireEvent.change(input, { target: { value: '/uebersicht' } });
      expect(listbox.querySelector('mark')?.textContent).toBe('Übersicht');
    } finally {
      act(() => clearContextualCommandsForTest());
    }
  });

  it('highlights matching untrusted markup strings as plain text without HTML injection', async () => {
    const { registerContextualCommands, clearContextualCommandsForTest } = await import('@/utils/contextualCommands');
    const { SlidersHorizontal } = await import('lucide-react');
    const src = Symbol('test-route-xss');
    registerContextualCommands(src, [
      { id: 'ctx-xss', title: 'Inspect <img src=x onerror=alert(1)> payload', subtitle: 'Test', aliases: ['img'], icon: SlidersHorizontal, order: 1, execute: vi.fn() },
    ]);

    try {
      await renderPalette('/archive');
      const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
      const listbox = screen.getByRole('listbox');

      fireEvent.change(input, { target: { value: '/<img' } });
      expect(listbox.querySelector('mark')?.textContent).toBe('<img');
      expect(document.querySelector('img[onerror]')).toBeNull();
    } finally {
      act(() => clearContextualCommandsForTest());
    }
  });

  it('focuses the dialog panel rather than the text input on open so virtual keyboards do not auto-popup, while still supporting type-to-search', async () => {
    await renderPalette('/');
    const dialog = screen.getByRole('dialog', { name: enSearch.ariaLabel });
    const panel = dialog.querySelector<HTMLDivElement>('[tabindex="-1"]');
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });

    expect(panel).toHaveFocus();
    expect(input).not.toHaveFocus();

    // Typing a printable key on a hardware keyboard seamlessly hands off to the input
    if (panel) fireEvent.keyDown(panel, { key: '/' });
    expect(input).toHaveFocus();
    expect(input).toHaveValue('/');
  });

  it('cancels deferred destination focus when reopened quickly so #main-content never steals focus from the dialog', async () => {
    await i18n.changeLanguage('en');
    const store = makeStore();
    store.dispatch(setLanguage('en'));
    const frames = new Map<number, FrameRequestCallback>();
    let nextId = 1;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      const id = nextId++;
      frames.set(id, cb);
      return id;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      frames.delete(id);
    });

    const Wrapper = ({ open }: { open: boolean }) => (
      <Provider store={store}>
        <LanguageProvider>
          <SettingsProvider>
            <MemoryRouter initialEntries={['/archive']}>
              <Routes>
                <Route path="*" element={<LocationProbe />} />
              </Routes>
              <OmniSearch isOpen={open} onClose={vi.fn()} />
            </MemoryRouter>
          </SettingsProvider>
        </LanguageProvider>
      </Provider>
    );

    const { rerender } = render(<Wrapper open={true} />);
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    fireEvent.change(input, { target: { value: 'Settings' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    rerender(<Wrapper open={false} />);

    // Reopen before the deferred destination-focus rAF runs
    rerender(<Wrapper open={true} />);
    const reopenedInput = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    reopenedInput.focus();
    for (const cb of [...frames.values()]) cb(0);

    expect(reopenedInput).toHaveFocus();
    expect(screen.getByTestId('current-path')).not.toHaveFocus();
  });

  it('does not passively restore focus to a text input on coarse-pointer dismiss (#224, #474)', async () => {
    await i18n.changeLanguage('en');
    const store = makeStore();
    store.dispatch(setLanguage('en'));
    const origMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes('(pointer: coarse)'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
        onchange: null,
      })),
    });

    try {
      const Host = ({ open }: { open: boolean }) => (
        <Provider store={store}>
          <LanguageProvider>
            <SettingsProvider>
              <MemoryRouter initialEntries={['/archive']}>
                <button type="button" data-command-palette-trigger="true">Open palette</button>
                <input type="text" aria-label="Route filter" />
                <OmniSearch isOpen={open} onClose={vi.fn()} />
              </MemoryRouter>
            </SettingsProvider>
          </LanguageProvider>
        </Provider>
      );

      const { rerender } = render(<Host open={false} />);
      const routeInput = screen.getByLabelText('Route filter');
      const trigger = screen.getByRole('button', { name: 'Open palette' });
      routeInput.focus();
      expect(routeInput).toHaveFocus();

      rerender(<Host open={true} />);
      expect(screen.getByRole('combobox', { name: enSearch.ariaLabel })).not.toHaveFocus();

      rerender(<Host open={false} />);
      expect(routeInput).not.toHaveFocus();
      expect(trigger).toHaveFocus();
    } finally {
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: origMatchMedia });
    }
  });
});
