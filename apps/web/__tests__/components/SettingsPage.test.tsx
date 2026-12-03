import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { Settings } from '@/components/settings/SettingsPage';
import { SETTINGS_TABS } from '@/config/settingsTabs';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import en from '@/locales/en/settings.json';
import settingsReducer, { setActiveTab, setLanguage } from '@/store/slices/settingsSlice';

vi.mock('@/store/store', () => ({ persistor: { pause: vi.fn(), persist: vi.fn() } }));
vi.mock('@/services/dbService', () => ({
  dbService: {
    onClearedElsewhere: vi.fn(), setAutoCleanup: vi.fn(),
    getStorageStats: async () => ({ totalRecords: 0 }), checkQuota: async () => ({ usage: 0, available: 0 }),
  },
}));
vi.mock('@/services/secureApiKeyService', () => ({
  secureApiKeyService: { hasApiKey: async () => false, hasProviderKey: async () => false, getProviderKey: async () => null, getApiKey: async () => null },
}));

const makeStore = () => configureStore({ reducer: { settings: settingsReducer } });
let store: ReturnType<typeof makeStore>;

beforeEach(async () => {
  await i18n.changeLanguage('en');
  store = makeStore();
  store.dispatch(setLanguage('en'));
  render(
    <Provider store={store}>
      <MemoryRouter><SettingsProvider><LanguageProvider><Settings /></LanguageProvider></SettingsProvider></MemoryRouter>
    </Provider>,
  );
});
afterEach(cleanup);

describe('settings page', () => {
  it('offers exactly the tabs that exist', () => {
    for (const tab of SETTINGS_TABS) expect(screen.getByRole('button', { name: en.tabs[tab] })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /backup|advanced|performance/i })).toBeNull();
  });

  it.each([
    ['GENERAL', en.labels.fontSize], ['INTELLIGENCE', en.neural.noApiKey], ['INTERFACE', en.labels.contrast],
    ['PRIVACY', en.labels.autoClearCache], ['SYSTEM', en.labels.appVersion],
  ] as const)('shows the content of %s', (tab, text) => {
    fireEvent.click(screen.getByRole('button', { name: en.tabs[tab] }));
    expect(store.getState().settings.activeTab).toBe(tab);
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
  });

  it('promises nothing that the app does not do', () => {
    for (const tab of SETTINGS_TABS) {
      store.dispatch(setActiveTab(tab));
      expect(document.body.textContent, tab).not.toMatch(/incognito|telemetry|unrestricted|safety protocol|backup|top-?k|penalty/i);
    }
  });

  it('changes the size of the text', () => {
    fireEvent.click(screen.getByRole('button', { name: en.tabs.INTERFACE }));
    const sizes = within(screen.getByRole('group', { name: en.labels.fontSize }));
    const large = sizes.getByRole('button', { name: en.labels.fontSizes.large });
    expect(large).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(large);
    expect(large).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.style.fontSize).toBe('18px');
  });

  it('exposes pressed state on the interface language selector buttons', () => {
    fireEvent.click(screen.getByRole('button', { name: en.tabs.INTERFACE }));
    const deBtn = screen.getByRole('button', { name: new RegExp(en.labels.languageGerman) });
    const enBtn = screen.getByRole('button', { name: new RegExp(en.labels.languageEnglish) });
    expect(enBtn).toHaveAttribute('aria-pressed', 'true');
    expect(deBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(deBtn);
    expect(store.getState().settings.language).toBe('de');
    expect(deBtn).toHaveAttribute('aria-pressed', 'true');
  });
});
