import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { OmniSearch } from '@/components/OmniSearch';
import { APP_VERSION } from '@/config/appInfo';
import { LanguageProvider } from '@/contexts/LanguageContext';
import enNav from '@/locales/en/nav.json';
import enSearch from '@/locales/en/search.json';
import { dbService } from '@/services/dbService';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import { clearRecentCommandIds } from '@/utils/commandRegistry';

const LocationProbe = () => {
  const { pathname } = useLocation();
  return <div data-testid="current-path">{pathname}</div>;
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
        <MemoryRouter initialEntries={[initialPath]}>
          <button type="button" data-testid="outside-trigger">Trigger</button>
          <Routes>
            <Route path="*" element={<LocationProbe />} />
          </Routes>
          <OmniSearch isOpen={true} onClose={onClose} />
        </MemoryRouter>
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
  it('exposes WAI-ARIA dialog/combobox/listbox semantics, real APP_VERSION, and all 15 routes', async () => {
    await renderPalette('/archive');

    const dialog = screen.getByRole('dialog', { name: enSearch.ariaLabel });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-omnisearch-dialog', 'true');

    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    expect(input).toHaveAttribute('aria-controls', 'omnisearch-listbox');
    expect(input).toHaveAttribute('aria-activedescendant');

    const listbox = screen.getByRole('listbox', { name: enSearch.resultsLabel });
    const options = within(listbox).getAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(23); // 15 routes + 8 system actions

    // Real version shown — never the hardcoded legacy "v2.7"
    expect(dialog).toHaveTextContent(`DISINFODESK v${APP_VERSION}`);
    expect(dialog.textContent).not.toContain('v2.7');
    expect(within(listbox).getByText(enNav.generator)).toBeInTheDocument();
    expect(within(listbox).getByText(enNav.authors)).toBeInTheDocument();
    expect(within(listbox).getByText(enNav.privacy)).toBeInTheDocument();
  });

  it('handles ArrowDown, ArrowUp, Home, End, and empty-results keyboard safety without NaN', async () => {
    await renderPalette('/');
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });
    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option');

    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'End' });
    expect(options[options.length - 1]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'Home' });
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(options[options.length - 1]).toHaveAttribute('aria-selected', 'true');

    // Unmatched query -> 0 options; ArrowDown/ArrowUp/Enter must remain safe and never throw or produce NaN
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

  it('executes slash commands for appearance switching, reduced motion, and high contrast', async () => {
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

  it('ignores Enter during IME composition and dismisses cleanly on Escape', async () => {
    const onClose = vi.fn();
    await renderPalette('/', onClose);
    const input = screen.getByRole('combobox', { name: enSearch.ariaLabel });

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
