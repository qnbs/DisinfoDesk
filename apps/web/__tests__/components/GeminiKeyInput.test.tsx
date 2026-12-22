import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { Settings } from '@/components/settings/SettingsPage';
import { GlobalEffects } from '@/components/GlobalEffects';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import en from '@/locales/en/settings.json';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import settingsReducer, { setActiveTab, setLanguage } from '@/store/slices/settingsSlice';

vi.mock('@/store/store', () => ({ persistor: { pause: vi.fn(), persist: vi.fn(), flush: vi.fn().mockResolvedValue(undefined) } }));
vi.mock('@/services/dbService', () => ({
  dbService: {
    onClearedElsewhere: vi.fn(), setAutoCleanup: vi.fn(), waitForRootSettingsWrite: async () => {},
    getStorageStats: async () => ({ totalRecords: 0 }), checkQuota: async () => ({ usage: 0, available: 0 }),
  },
}));

const AUTH_KEY = 'AQ.' + 'Ab8_-'.repeat(10);
const STANDARD_KEY = 'AIza' + 'A'.repeat(35);
const store = vi.fn();
const google = vi.fn<typeof fetch>();

beforeEach(async () => {
  await i18n.changeLanguage('en');
  store.mockReset().mockResolvedValue(undefined);
  google.mockReset();
  vi.stubGlobal('fetch', google);
  vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(false);
  vi.spyOn(secureApiKeyService, 'setProviderKey').mockImplementation(store);
  const redux = configureStore({ reducer: { settings: settingsReducer } });
  redux.dispatch(setLanguage('en'));
  redux.dispatch(setActiveTab('PRIVACY'));
  render(
    <Provider store={redux}>
      <MemoryRouter><SettingsProvider><LanguageProvider><GlobalEffects><Settings /></GlobalEffects></LanguageProvider></SettingsProvider></MemoryRouter>
    </Provider>,
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const save = (key: string) => {
  fireEvent.change(screen.getByLabelText(/Gemini API Key/), { target: { value: key } });
  fireEvent.click(screen.getAllByRole('button', { name: en.apiKeys.saveKey })[0]);
};

describe('Gemini key input', () => {
  it.each([AUTH_KEY, STANDARD_KEY])('tests and stores both key formats (%s)', async (key) => {
    google.mockResolvedValue(Response.json({ models: [] }));
    save(key);
    expect(await screen.findByText(en.apiKeys.savedEncrypted)).toBeInTheDocument();
    expect(google.mock.calls[0][1]?.headers).toEqual({ 'x-goog-api-key': key });
    expect(store).toHaveBeenCalledWith('gemini', key);
  });

  it('does not store a key that Google rejects', async () => {
    google.mockResolvedValue(new Response('', { status: 401 }));
    save(AUTH_KEY);
    expect(await screen.findByText(en.apiKeys.keyInvalidAccessDenied)).toBeInTheDocument();
    expect(store).not.toHaveBeenCalled();
  });

  it('never calls a key validated when the test could not reach Google', async () => {
    google.mockRejectedValue(new TypeError('offline'));
    save(AUTH_KEY);
    await waitFor(() => expect(store).toHaveBeenCalledWith('gemini', AUTH_KEY));
    expect(await screen.findByText(en.apiKeys.connectionTestFailed)).toBeInTheDocument();
    expect(screen.queryByText(en.apiKeys.savedEncrypted)).toBeNull();
  });

  it('names the mistake for a key of another provider and sends nothing', () => {
    save('sk-ant-' + 'a'.repeat(40));
    expect(screen.getByLabelText(/Gemini API Key/)).toBeInvalid();
    expect(screen.getByLabelText(/Gemini API Key/)).toHaveAccessibleDescription(en.apiKeys.otherProviderKey);
    expect(screen.getAllByRole('status').map(({ textContent }) => textContent)).toContain(en.apiKeys.invalidKeyFormat);
    expect(google).not.toHaveBeenCalled();
  });
});
