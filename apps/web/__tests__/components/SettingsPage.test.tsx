import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { GlobalEffects } from '@/components/GlobalEffects';
import { Settings } from '@/components/settings/SettingsPage';
import { SETTINGS_TABS } from '@/config/settingsTabs';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import en from '@/locales/en/settings.json';
import de from '@/locales/de/settings.json';
import settingsReducer, { setActiveTab, setLanguage, updateSetting } from '@/store/slices/settingsSlice';

vi.mock('@/store/store', () => ({ persistor: { pause: vi.fn(), persist: vi.fn(), flush: vi.fn().mockResolvedValue(undefined) } }));
vi.mock('@/services/dbService', () => ({
  dbService: {
    onClearedElsewhere: vi.fn(), setAutoCleanup: vi.fn(), waitForRootSettingsWrite: async () => {},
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
      <MemoryRouter><SettingsProvider><LanguageProvider><GlobalEffects><Settings /></GlobalEffects></LanguageProvider></SettingsProvider></MemoryRouter>
    </Provider>,
  );
});
afterEach(cleanup);

describe('settings page', () => {
  it('offers exactly the tabs that exist inside an accessible tablist', () => {
    const tablist = screen.getByRole('tablist', { name: en.sidebarConfig });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(SETTINGS_TABS.length);
    expect(tablist.children).toHaveLength(SETTINGS_TABS.length);
    expect(tablist).toHaveAttribute('aria-orientation', 'horizontal');
    for (const tab of SETTINGS_TABS) expect(within(tablist).getByRole('tab', { name: en.tabs[tab] })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /backup|advanced|performance/i })).toBeNull();
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    expect(tabs[0]).toHaveAttribute('aria-controls', 'settings-panel-general');
    expect(tabs[1]).not.toHaveAttribute('aria-controls');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'settings-tab-general');
  });

  it('supports orientation-matched arrow, Home, and End keyboard navigation with roving focus', () => {
    const tabs = screen.getAllByRole('tab');
    tabs[0].focus();
    // On horizontal mobile tablist, ArrowDown does not hijack scroll or switch tabs
    fireEvent.keyDown(tabs[0], { key: 'ArrowDown' });
    expect(store.getState().settings.activeTab).toBe('GENERAL');

    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(store.getState().settings.activeTab).toBe('INTELLIGENCE');
    expect(document.activeElement).toBe(tabs[1]);
    expect(screen.getByRole('tabpanel')).toHaveAttribute('id', 'settings-panel-intelligence');

    fireEvent.keyDown(tabs[1], { key: 'End' });
    expect(store.getState().settings.activeTab).toBe('SYSTEM');
    expect(document.activeElement).toBe(tabs[4]);

    fireEvent.keyDown(tabs[4], { key: 'Home' });
    expect(store.getState().settings.activeTab).toBe('GENERAL');
    expect(document.activeElement).toBe(tabs[0]);
  });

  it.each([
    ['GENERAL', en.labels.fontSize], ['INTELLIGENCE', en.neural.noApiKey], ['INTERFACE', en.labels.contrast],
    ['PRIVACY', en.labels.autoClearCache], ['SYSTEM', en.labels.appVersion],
  ] as const)('shows the content of %s', (tab, text) => {
    fireEvent.click(screen.getByRole('tab', { name: en.tabs[tab] }));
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
    fireEvent.click(screen.getByRole('tab', { name: en.tabs.INTERFACE }));
    const sizes = within(screen.getByRole('group', { name: en.labels.fontSize }));
    const large = sizes.getByRole('button', { name: en.labels.fontSizes.large });
    expect(large).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(large);
    expect(large).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.style.fontSize).toBe('18px');
  });

  it('changes the persistent appearance preference using native radio controls', () => {
    fireEvent.click(screen.getByRole('tab', { name: en.tabs.INTERFACE }));
    const light = screen.getByRole('radio', { name: en.labels.appearances.light });
    expect(screen.getByRole('group', { name: en.labels.appearance })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: en.labels.appearances.dark })).toBeChecked();
    fireEvent.click(light);
    expect(light).toBeChecked();
    expect(store.getState().settings.config.appearancePreference).toBe('light');
  });

  it('exposes pressed state on the interface language selector buttons', () => {
    fireEvent.click(screen.getByRole('tab', { name: en.tabs.INTERFACE }));
    const deBtn = screen.getByRole('button', { name: new RegExp(en.labels.languageGerman) });
    const enBtn = screen.getByRole('button', { name: new RegExp(en.labels.languageEnglish) });
    expect(enBtn).toHaveAttribute('aria-pressed', 'true');
    expect(deBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(deBtn);
    expect(store.getState().settings.language).toBe('de');
    expect(deBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('associates the Ollama endpoint label and validation message in both languages', async () => {
    act(() => store.dispatch(updateSetting({ key: 'aiProvider', value: 'ollama' })));
    fireEvent.click(screen.getByRole('tab', { name: en.tabs.INTELLIGENCE }));
    const input = screen.getByRole('textbox', { name: en.ollamaLocality.label });
    input.focus();
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleDescription(en.ollamaLocality.loopback);
    fireEvent.change(input, { target: { value: 'not an endpoint' } });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(en.ollamaLocality.invalid);
    await act(async () => {
      store.dispatch(setLanguage('de'));
      await i18n.changeLanguage('de');
    });
    expect(screen.getByLabelText(de.ollamaLocality.label)).toHaveAccessibleDescription(de.ollamaLocality.invalid);
  });
});
