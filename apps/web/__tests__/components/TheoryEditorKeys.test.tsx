/** The Theory Lab says which key is missing for what, and does not lose a draft on the way to it (#199). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TheoryEditor } from '@/components/TheoryEditor';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/contexts/ToastContext';
import i18n from '@/i18n/init';
import en from '@/locales/en/editor.json';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';
import theoriesReducer from '@/store/slices/theoriesSlice';
import type { AIProvider } from '@/types';

async function open(provider: AIProvider, hasKey: boolean) {
  vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(hasKey);
  const store = configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer } });
  store.dispatch(setLanguage('en'));
  store.dispatch(updateSetting({ key: 'aiProvider', value: provider }));
  await act(async () => void render(
    <Provider store={store}><LanguageProvider><ToastProvider>
      <MemoryRouter initialEntries={['/editor']}>
        <Routes>
          <Route path="/editor" element={<TheoryEditor />} />
          <Route path="/settings" element={<p>settings page</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider></LanguageProvider></Provider>,
  ));
}

beforeEach(() => i18n.changeLanguage('en'));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('Theory Lab without a key', () => {
  it('asks before a draft would be lost on the way to the settings', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await open('gemini', false);
    const setUp = () => fireEvent.click(screen.getByRole('button', { name: 'Set up key' }));
    const title = screen.getAllByRole('textbox')[0];
    fireEvent.change(title, { target: { value: 'My draft' } });
    setUp();
    expect(confirm).toHaveBeenCalledExactlyOnceWith(en.discard);
    expect(title).toHaveValue('My draft');

    confirm.mockReturnValue(true);
    setUp();
    expect(screen.getByText('settings page')).toBeInTheDocument();
  });

  it('goes to the settings without a question if nothing was written', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await open('gemini', false);
    fireEvent.click(screen.getByRole('button', { name: 'Set up key' }));
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.getByText('settings page')).toBeInTheDocument();
  });

  it('does not blame a missing key for an image that this provider cannot make', async () => {
    await open('anthropic', false);
    expect(screen.getAllByText('No AI provider is set up')).toHaveLength(1);
    expect(screen.getByText('This does not work with Anthropic Claude, so far only with Google Gemini.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create a picture with AI' })).toBeDisabled();
    cleanup();
    await open('gemini', false);
    expect(screen.getAllByText('No AI provider is set up')).toHaveLength(2);
    cleanup();
    await open('gemini', true);
    expect(screen.queryByText('No AI provider is set up')).toBeNull();
    expect(screen.getByText('Google Gemini')).toBeInTheDocument();
  });
});

describe('Theory Lab headings', () => {
  it('has one main heading; the preview title is below it', async () => {
    await open('gemini', true);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: 'UNTITLED PROJECT' })).toBeInTheDocument();
  });
});
