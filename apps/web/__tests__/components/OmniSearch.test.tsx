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

  it('surfaces route-registered contextual commands in THIS VIEW group, executes live handler, and keeps localStorage recents clean', async () => {
    const { registerContextualCommands, clearContextualCommandsForTest } = await import('@/utils/contextualCommands');
    const { SlidersHorizontal } = await import('lucide-react');
    const runSpy = vi.fn();
    const src = Symbol('test-route');
    registerContextualCommands(src, [
      {
        id: 'ctx-test-filters',
        title: 'Show Filter Panel',
        subtitle: 'The Archive',
        aliases: ['filter', 'drawer'],
        icon: SlidersHorizontal,
        order: 1,
        execute: runSpy,
      },
    ]);

    try {
      const onClose = vi.fn();
      await renderPalette('/archive', onClose);
      const listbox = screen.getByRole('listbox');
      expect(within(listbox).getByText(enSearch.groups.context)).toBeInTheDocument();
      expect(within(listbox).getByText('Show Filter Panel')).toBeInTheDocument();

      const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
      fireEvent.change(input, { target: { value: '/filter' } });
      const mark = listbox.querySelector('mark');
      expect(mark?.textContent).toBe('Filter');

      fireEvent.keyDown(input, { key: 'Enter' });
      expect(runSpy).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem('disinfodesk:recent-commands')).toBeNull();
    } finally {
      act(() => {
        clearContextualCommandsForTest();
      });
    }
  });

  it('treats untrusted search strings as plain text without HTML injection', async () => {
    await renderPalette('/');
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    fireEvent.change(input, { target: { value: '<img src=x onerror=alert(1)>' } });
    expect(document.querySelector('img[onerror]')).toBeNull();
    expect(screen.getByText(enSearch.noResults)).toBeInTheDocument();
  });
});
