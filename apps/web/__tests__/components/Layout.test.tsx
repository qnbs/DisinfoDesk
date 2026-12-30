/** Navigation: everything is reachable, nothing is invented, nothing is recorded (#306). */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useEffect } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { Layout } from '@/components/Layout';
import { Activity, Feather, Scroll, Skull } from 'lucide-react';
import { MOBILE_PAGES, NAV_GROUPS } from '@/components/layout/navigation';
import { readItem, writeItem } from '@/utils/safeStorage';
import { LAST_SEEN_VERSION_KEY } from '@/config/storageNames';
import { APP_VERSION } from '@/config/appInfo';
import { PRIVACY_POLICY_VERSION } from '@/config/system';
import { LanguageProvider } from '@/contexts/LanguageContext';
import deCommon from '@/locales/de/common.json';
import deLayout from '@/locales/de/layout.json';
import deNav from '@/locales/de/nav.json';
import enCommon from '@/locales/en/common.json';
import enLayout from '@/locales/en/layout.json';
import enNav from '@/locales/en/nav.json';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';
import theoriesReducer from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import type { Language } from '@/types';

vi.mock('@/components/OmniSearch', () => ({ OmniSearch: () => null }));
vi.mock('@/components/ui/WhatsNewModal', () => ({ WhatsNewModal: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <p>news</p> : null) }));
vi.mock('@/utils/safeStorage', () => ({ readItem: vi.fn(() => APP_VERSION), writeItem: vi.fn(), removeItem: vi.fn() }));

const TEXTS = {
  de: { common: deCommon, nav: deNav, layout: deLayout },
  en: { common: enCommon, nav: enNav, layout: enLayout },
};
let go: (path: string) => void;
const Page = () => {
  const navigate = useNavigate();
  useEffect(() => void (go = (path) => void navigate(path)), [navigate]);
  return <p>page content</p>;
};

const PAGES = NAV_GROUPS.flatMap(({ pages }) => [...pages]);
const makeStore = () => configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer } });
let store: ReturnType<typeof makeStore>;

async function open(language: Language, consent = true, policy = PRIVACY_POLICY_VERSION) {
  await i18n.changeLanguage(language);
  store = makeStore();
  store.dispatch(setLanguage(language));
  if (consent) {
    for (const [key, value] of [['hasSeenOnboarding', true], ['hasAgeConsent', true], ['hasAcceptedPrivacy', true], ['acceptedPrivacyVersion', policy]] as const) {
      store.dispatch(updateSetting({ key, value }));
    }
  }
  await act(async () => void render(
    <Provider store={store}><LanguageProvider>
      <MemoryRouter><Routes><Route element={<Layout />}><Route path="*" element={<Page />} /></Route></Routes></MemoryRouter>
    </LanguageProvider></Provider>,
  ));
}
const main = (language: Language) => within(screen.getByRole('navigation', { name: TEXTS[language].layout.mainNavigation }));

let isOnline = true;
const connect = (state: boolean) => act(() => {
  isOnline = state;
  window.dispatchEvent(new Event(state ? 'online' : 'offline'));
});

beforeEach(() => {
  isOnline = true;
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => isOnline);
});
afterEach(cleanup);

describe('navigation', () => {
  it('contains every page that can be opened without an id or a link', () => {
    const app = readFileSync(resolve(__dirname, '../../App.tsx'), 'utf-8');
    const routes = [...app.matchAll(/path: "([\w-]+)"/g)].map(([, path]) => `/${path}`).filter((path) => path !== '/shared');
    expect(PAGES.map(({ path }) => path).sort()).toEqual(['/', ...routes].sort());
  });

  it('lists no page twice, and offers known ones in the bar of small screens', () => {
    expect(new Set(PAGES.map(({ path }) => path)).size).toBe(PAGES.length);
    for (const id of MOBILE_PAGES) expect(PAGES.map((page) => page.id)).toContain(id);
  });

  // Owner direction (#302, #304): the five places to explore, in this order, and their icons.
  it('puts Dashboard, Archive, Authors, Media and Generator in the bar, with the expected icons', () => {
    expect(MOBILE_PAGES).toEqual(['dashboard', 'archive', 'authors', 'media', 'generator']);
    const icon = (id: string) => PAGES.find((page) => page.id === id)?.Icon;
    expect(icon('archive')).toBe(Scroll);
    expect(icon('authors')).toBe(Feather);
    expect(icon('virality')).toBe(Activity);
    expect(icon('generator')).toBe(Skull);
  });
});

describe.each(['de', 'en'] as const)('layout (%s)', (language) => {
  const { nav, layout } = TEXTS[language];

  it('shows the five places to explore in the bar of small screens, in order, by their short names', async () => {
    await open(language);
    const bar = within(screen.getByRole('navigation', { name: layout.quickNavigation }));
    const links = bar.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/archive', '/authors', '/media', '/satire']);
    const names = MOBILE_PAGES.map((id) => nav.short[id as keyof typeof nav.short]);
    expect(links.map((link) => link.textContent?.replace('💀', '').trim())).toEqual(names);
  });

  it('shows all pages in named groups', async () => {
    await open(language);
    for (const { id, pages } of NAV_GROUPS) {
      const group = main(language).getByRole('group', { name: layout.groups[id] });
      // The accessible name: a decorative emoji such as the Generator's skull is hidden from it.
      const links = within(group).getAllByRole('link');
      expect(links).toHaveLength(pages.length);
      pages.forEach((page, index) => expect(links[index]).toHaveAccessibleName(nav[page.id]));
    }
  });

  it('marks the current page for screen readers', async () => {
    await open(language);
    const link = main(language).getByRole('link', { name: nav.factcheck });
    expect(link).not.toHaveAttribute('aria-current');
    await act(async () => void fireEvent.click(link));
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('records no visits', async () => {
    await open(language);
    await act(async () => void fireEvent.click(main(language).getByRole('link', { name: nav.archive })));
    expect(store.getState().settings.logs).toEqual([]);
  });

  it('can be skipped, without leaving the page', async () => {
    await open(language);
    const followed = fireEvent.click(screen.getByRole('link', { name: layout.skip }));
    expect(followed).toBe(false);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('says in this language that there is no connection', async () => {
    await open(language);
    expect(screen.queryByText(layout.offline)).toBeNull();
    connect(false);
    expect(screen.getByRole('status')).toHaveTextContent(layout.offline);
    connect(true);
    expect(screen.queryByText(layout.offline)).toBeNull();
  });

  it('hides the bottom sheet while closed and exposes a 6th Menu trigger in the bottom bar with no top hamburger', async () => {
    await open(language);
    const bar = within(screen.getByRole('navigation', { name: layout.quickNavigation }));
    const toggle = bar.getByRole('button', { name: layout.openMenu });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
    expect(toggle).toHaveTextContent(nav.short.menu);
    expect(screen.queryByRole('dialog')).toBeNull();
    // Only one Menu trigger exists (the redundant top-right header hamburger is retired).
    expect(screen.getAllByRole('button', { name: layout.openMenu })).toHaveLength(1);

    fireEvent.click(toggle);
    const dialog = screen.getByRole('dialog', { name: layout.mainNavigation });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(bar.getByRole('button', { name: layout.closeMenu })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('main', { hidden: true })).toHaveAttribute('aria-hidden', 'true');
    // Focus moves into the sheet close button when opened.
    const closeBtn = within(dialog).getByRole('button', { name: language === 'de' ? 'Schließen' : 'Close' });
    expect(closeBtn).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bar.getByRole('button', { name: layout.openMenu })).toHaveFocus();
  });

  describe('the menu of small screens', () => {
    beforeEach(async () => {
      await open(language);
      fireEvent.click(screen.getByRole('button', { name: layout.openMenu }));
    });
    const isClosed = () => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('button', { name: layout.openMenu })).toHaveAttribute('aria-expanded', 'false');
    };

    it('exposes every destination grouped by category inside the bottom sheet', () => {
      const dialog = within(screen.getByRole('dialog', { name: layout.mainNavigation }));
      for (const { id, pages } of NAV_GROUPS) {
        const group = dialog.getByRole('group', { name: layout.groups[id] });
        const links = within(group).getAllByRole('link');
        expect(links).toHaveLength(pages.length);
        pages.forEach((page, index) => expect(links[index]).toHaveAccessibleName(nav[page.id]));
      }
    });

    it('closes after a choice inside the bottom sheet, and moves focus to the page', async () => {
      const dialog = within(screen.getByRole('dialog', { name: layout.mainNavigation }));
      await act(async () => void fireEvent.click(dialog.getByRole('link', { name: nav.virality })));
      isClosed();
      expect(screen.getByRole('main')).toHaveFocus();
      // Secondary routes highlight the Menu slot in the bottom bar.
      const bar = within(screen.getByRole('navigation', { name: layout.quickNavigation }));
      expect(bar.getByRole('button', { name: layout.openMenu }).className).toContain('text-accent-cyan');
    });

    it('traps Tab focus inside the open bottom sheet and restores focus on backdrop or close click', () => {
      const dialog = screen.getByRole('dialog', { name: layout.mainNavigation });
      const focusables = dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      first.focus();
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
      expect(last).toHaveFocus();

      fireEvent.keyDown(document, { key: 'Tab' });
      expect(first).toHaveFocus();

      // Stray focus outside the dialog is pulled back inside on Tab
      document.body.focus();
      fireEvent.keyDown(document, { key: 'Tab' });
      expect(first).toHaveFocus();

      fireEvent.click(screen.getByTestId('mobile-nav-backdrop'));
      isClosed();
      expect(screen.getByRole('button', { name: layout.openMenu })).toHaveFocus();
    });

    it('closes when the page changes in another way and does not reopen when returning', async () => {
      await act(async () => void go('/help'));
      isClosed();
      await act(async () => void go('/'));
      isClosed();
    });

    it('gives way to the search', () => {
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      isClosed();
      expect(store.getState().ui.isSearchOpen).toBe(true);
    });

    it('moves focus to the menu trigger before opening release notes from the bottom sheet', () => {
      const dialog = within(screen.getByRole('dialog', { name: layout.mainNavigation }));
      const versionButton = dialog.getByRole('button', {
        name: layout.openReleaseNotes.replace('{{version}}', APP_VERSION),
      });
      fireEvent.click(versionButton);
      isClosed();
      expect(screen.getByRole('button', { name: layout.openMenu })).toHaveFocus();
      expect(store.getState().ui.updateModal.isOpen).toBe(true);
    });
  });

  it('opens the search with the keyboard', async () => {
    await open(language);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(store.getState().ui.isSearchOpen).toBe(true);
  });

  it('exposes a single top-right shell Command Palette trigger and no duplicate triggers in sidebar or mobile sheet (#474)', async () => {
    await open(language);
    const label = TEXTS[language].common.openCommandPalette;
    const triggers = screen.getAllByRole('button', { name: label });
    expect(triggers).toHaveLength(1);
    expect(triggers[0]).toHaveAttribute('data-command-palette-trigger', 'true');
    expect(triggers[0]).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K');
    expect(within(screen.getByRole('navigation', { name: layout.mainNavigation })).queryByRole('button', { name: label })).toBeNull();

    // Opening mobile sheet must not expose a duplicate Command Palette trigger inside the sheet
    fireEvent.click(screen.getByRole('button', { name: layout.openMenu }));
    const sheet = screen.getByRole('dialog', { name: layout.mainNavigation });
    expect(within(sheet).queryByRole('button', { name: label })).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(triggers[0]);
    expect(store.getState().ui.isSearchOpen).toBe(true);
  });

  it('waits for renewed privacy consent before showing release notes after an update', async () => {
    vi.mocked(readItem).mockReturnValue('2.3.0');
    try {
      await open(language, true, 'previous-policy');
      expect(store.getState().ui.updateModal.isOpen).toBe(false);
      expect(screen.queryByText('page content')).toBeNull();
      await act(async () => {
        store.dispatch(updateSetting({ key: 'acceptedPrivacyVersion', value: PRIVACY_POLICY_VERSION }));
        store.dispatch(updateSetting({ key: 'hasSeenOnboarding', value: true }));
      });
      expect(store.getState().ui.updateModal.isOpen).toBe(true);
    } finally {
      vi.mocked(readItem).mockReturnValue(APP_VERSION);
    }
  });

  it('stores the current version without auto-opening What\'s New for new users and keeps it reachable from the menu (#611)', async () => {
    vi.mocked(readItem).mockReturnValue(null);
    vi.mocked(writeItem).mockClear();
    try {
      await open(language, false);
      expect(store.getState().ui.updateModal.isOpen).toBe(false);
      expect(writeItem).not.toHaveBeenCalledWith(LAST_SEEN_VERSION_KEY, APP_VERSION);

      await act(async () => {
        store.dispatch(updateSetting({ key: 'hasAgeConsent', value: true }));
        store.dispatch(updateSetting({ key: 'hasAcceptedPrivacy', value: true }));
        store.dispatch(updateSetting({ key: 'acceptedPrivacyVersion', value: PRIVACY_POLICY_VERSION }));
        store.dispatch(updateSetting({ key: 'hasSeenOnboarding', value: true }));
      });

      expect(writeItem).toHaveBeenCalledWith(LAST_SEEN_VERSION_KEY, APP_VERSION);
      expect(store.getState().ui.updateModal.isOpen).toBe(false);

      // Still reachable manually from the sidebar version button
      const versionButton = main(language).getByRole('button', {
        name: layout.openReleaseNotes.replace('{{version}}', APP_VERSION),
      });
      await act(async () => void fireEvent.click(versionButton));
      expect(store.getState().ui.updateModal.isOpen).toBe(true);
    } finally {
      vi.mocked(readItem).mockReturnValue(APP_VERSION);
    }
  });

  it('shows What\'s New once when updating from an older stored version (#611)', async () => {
    vi.mocked(readItem).mockReturnValue('2.3.0');
    try {
      await open(language);
      expect(store.getState().ui.updateModal.isOpen).toBe(true);
    } finally {
      vi.mocked(readItem).mockReturnValue(APP_VERSION);
    }
  });

  it('treats users who cleared all data as new users and does not auto-open What\'s New (#611)', async () => {
    vi.mocked(readItem).mockReturnValue(null);
    vi.mocked(writeItem).mockClear();
    try {
      // After "Delete all data", LAST_SEEN_VERSION_KEY is absent and onboarding runs again
      await open(language);
      expect(writeItem).toHaveBeenCalledWith(LAST_SEEN_VERSION_KEY, APP_VERSION);
      expect(store.getState().ui.updateModal.isOpen).toBe(false);
    } finally {
      vi.mocked(readItem).mockReturnValue(APP_VERSION);
    }
  });

  it('shows no page without consent', async () => {
    await open(language, false);
    expect(screen.queryByText('page content')).toBeNull();
  });

  it('invents no status', async () => {
    await open(language);
    // Names may be creative (#302: The Vault, Threats, Debunk-Bot); they must not claim a state that nobody measures.
    // The connection notice is measured (navigator.onLine), so it is not part of the pattern.
    const texts = JSON.stringify([Object.values(nav), Object.values(layout)]);
    expect(texts).not.toMatch(/uplink|stable|secure|sicher\b|active|aktiv|status|\bok\b|\d+ ?(ms|%)/i);
    expect(document.body.textContent).not.toMatch(/BYOK|NO_KEY|CACHE_MODE|PHYSICS/);
  });
});

describe('page changes', () => {
  // WebView2 returns a value from scrollTo. An effect that passed it on made React call it as its cleanup
  // on the next page change, and the desktop app on Windows failed with "l is not a function" (#334).
  it('work when scrolling returns a value, as in WebView2', async () => {
    const scrollTo = vi.fn(() => Promise.resolve());
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: scrollTo });
    try {
      await open('en');
      await act(async () => go('/archive'));
      await act(async () => go('/media'));
      expect(scrollTo).toHaveBeenCalledTimes(3);
      expect(screen.getByText('page content')).toBeInTheDocument();
    } finally {
      delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    }
  });
});
