import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import { LanguageProvider } from '@/contexts/LanguageContext';
import i18n from '@/i18n/init';
import { FactCheckWizard } from '@/components/FactCheckWizard';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import * as shareService from '@/services/shareService';
import * as reportUtils from '@/utils/factCheckReport';

const analyze = vi.fn();
vi.mock('@/store/api/aiApi', () => ({ useAnalyzeTheoryQuery: (...args: unknown[]) => analyze(...args) }));

const CLAIM = 'My neighbor says that chemtrails contain aluminum. They make people here sick.';

const renderPage = async () => {
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(setLanguage('en'));
  render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/factcheck']}><FactCheckWizard /></MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
  await act(async () => {});
};
const openOwn = () => fireEvent.click(screen.getByRole('radio', { name: 'Your own claim' }));
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
const write = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: 'What do you want to check?' }), { target: { value } });

describe('own claim in the fact check (#199)', () => {
  const fetchSpy = vi.fn();
  beforeEach(async () => {
    sessionStorage.clear();
    vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(true);
    vi.stubGlobal('fetch', fetchSpy.mockReset());
    analyze.mockReset().mockReturnValue({ isLoading: false, isFetching: false, refetch: vi.fn() });
    await i18n.changeLanguage('en');
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('starts with the archive and keeps the text field unfocused after switching', async () => {
    await renderPage();
    expect(screen.getByRole('radio', { name: 'From the archive' })).toBeChecked();
    openOwn();
    expect(screen.getByRole('textbox', { name: 'What do you want to check?' })).not.toHaveFocus();
    expect(screen.getByText('Stays on this device. Nothing is sent.')).toBeInTheDocument();
  });

  it('goes from the text over the comparison to a sheet without a verdict and sends nothing', async () => {
    await renderPage();
    openOwn();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    write(CLAIM);
    next();

    expect(screen.getByRole('heading', { name: 'Do we already know this?' })).toHaveFocus();
    const entry = screen.getByRole('listitem', { name: 'Chemtrails' });
    expect(within(entry).getByRole('link', { name: 'Open entry: Chemtrails' })).toHaveAttribute('href', '/archive/t2');
    fireEvent.click(screen.getByRole('button', { name: 'Continue to the worksheet' }));

    expect(screen.getByRole('heading', { name: 'Worksheet' })).toHaveFocus();
    expect(screen.getByText('Not checked · no verdict')).toBeInTheDocument();
    expect(screen.getByText('My neighbor says that chemtrails contain aluminum.')).toBeInTheDocument();
    expect(screen.getByText('No similar entry. A source is missing.')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(analyze.mock.calls.every(([, options]) => options.skip)).toBe(true);
  });

  it('keeps the focus on the chosen option when switching', async () => {
    await renderPage();
    const own = screen.getByRole('radio', { name: 'Your own claim' });
    own.focus();
    fireEvent.click(own);
    expect(screen.getByRole('radio', { name: 'Your own claim' })).toHaveFocus();
    fireEvent.click(screen.getByRole('radio', { name: 'From the archive' }));
    expect(own).toBeInTheDocument();
  });

  it('moves the focus to the heading of the first step after going back and after a new claim, not into the text field', async () => {
    await renderPage();
    openOwn();
    write(CLAIM);
    next();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'What do you want to check?' })).toHaveFocus();
    next();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to the worksheet' }));
    fireEvent.click(screen.getByRole('button', { name: 'New claim' }));
    expect(screen.getByRole('heading', { name: 'What do you want to check?' })).toHaveFocus();
  });

  it('says that a missing match is no verdict', async () => {
    await renderPage();
    openOwn();
    write('Yesterday my brother baked a cake in the kitchen.');
    next();
    expect(screen.getByText(/Nothing recognized.*nothing about whether it is true/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search the archive' })).toHaveAttribute('href', '/archive');
  });

  it('restores the text after a reload and removes it with a new claim', async () => {
    await renderPage();
    openOwn();
    write(CLAIM);
    cleanup();
    await renderPage();
    expect(screen.getByRole('textbox', { name: 'What do you want to check?' })).toHaveValue(CLAIM);
    next();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to the worksheet' }));
    fireEvent.click(screen.getByRole('button', { name: 'New claim' }));
    expect(screen.getByRole('textbox', { name: 'What do you want to check?' })).toHaveValue('');
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('chemtrails');
  });

  it('copies and saves the sheet, and says when copying fails', async () => {
    const copy = vi.spyOn(shareService, 'copyShareLink').mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const save = vi.spyOn(reportUtils, 'downloadMarkdown').mockImplementation(() => {});
    await renderPage();
    openOwn();
    write(CLAIM);
    next();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to the worksheet' }));

    fireEvent.click(screen.getByRole('button', { name: 'Copy worksheet' }));
    expect(await screen.findByText('Copying was not possible.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy worksheet' }));
    expect(await screen.findByText('Worksheet copied ✓')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save as a file' }));
    expect(copy.mock.calls[1][0]).toContain('Not checked · no verdict');
    expect(save).toHaveBeenCalledWith({ markdown: copy.mock.calls[1][0], name: 'claim-worksheet' });
  });
});
