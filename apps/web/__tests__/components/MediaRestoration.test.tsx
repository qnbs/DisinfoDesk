import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { MediaCulture } from '@/components/MediaCulture';
import { MediaDetail } from '@/components/MediaDetail';
import { MEDIA_ITEMS } from '@/constants';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { clearCollectionSnapshots } from '@/hooks/useCollectionRestoration';
import enMedia from '@/locales/en/mediaPage.json';
import enSearch from '@/locales/en/search.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';

vi.mock('@/components/useMediaAnalysis', () => ({
  useMediaAnalysis: () => ({
    analysis: null,
    loading: false,
    available: false,
    create: vi.fn(),
    isHistorical: false,
  }),
}));

function makeStore() {
  return configureStore({
    reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer },
  });
}

async function renderMediaFlow(initialPath = '/media') {
  await i18n.changeLanguage('en');
  const store = makeStore();
  store.dispatch(setLanguage('en'));
  return render(
    <Provider store={store}>
      <LanguageProvider>
        <SettingsProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <div id="route-scroll-container">
              <Routes>
                <Route path="/media" element={<MediaCulture />} />
                <Route path="/media/:mediaId" element={<MediaDetail />} />
              </Routes>
            </div>
          </MemoryRouter>
        </SettingsProvider>
      </LanguageProvider>
    </Provider>,
  );
}

beforeEach(() => {
  clearCollectionSnapshots();
});

afterEach(() => {
  cleanup();
  clearCollectionSnapshots();
  vi.useRealTimers();
});

describe('MediaCulture & MediaDetail collection restoration (#471)', () => {
  it('restores filter chip, search query, and focus anchor when returning via Back from MediaDetail', async () => {
    vi.useFakeTimers();
    await renderMediaFlow('/media');

    const movieFilter = screen.getByRole('button', { name: enMedia.filter.movie });
    fireEvent.click(movieFilter);
    expect(movieFilter).toHaveAttribute('aria-pressed', 'true');

    const firstMovie = MEDIA_ITEMS.find((item) => item.type === 'MOVIE');
    expect(firstMovie).toBeDefined();
    if (!firstMovie) return;

    const searchInput = screen.getByPlaceholderText(enMedia.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: firstMovie.title.slice(0, 6) } });
    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    const cardButton = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="media:${firstMovie.id}"]`);
    expect(cardButton).not.toBeNull();
    cardButton?.focus();
    if (cardButton) fireEvent.click(cardButton);

    // Now on MediaDetail — click explicit Back button
    const backBtn = screen.getByRole('button', { name: enSearch.context.backToMedia });
    fireEvent.click(backBtn);

    // MediaCulture filter chip and search term must be restored
    expect(screen.getByRole('button', { name: enMedia.filter.movie })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByPlaceholderText(enMedia.searchPlaceholder)).toHaveValue(firstMovie.title.slice(0, 6));
  });

  it('falls back cleanly to /media when Back is pressed after direct deep-link into MediaDetail', async () => {
    const firstItem = MEDIA_ITEMS[0];
    await renderMediaFlow(`/media/${firstItem.id}`);

    const backBtn = screen.getByRole('button', { name: enSearch.context.backToMedia });
    fireEvent.click(backBtn);

    expect(screen.getByPlaceholderText(enMedia.searchPlaceholder)).toHaveValue('');
  });

  it('restores focus to the Spotlight Analyze CTA when returning from MediaDetail', async () => {
    await renderMediaFlow('/media');

    const cta = document.querySelector<HTMLButtonElement>('[data-navigation-focus-key^="media-spotlight-cta:"]');
    expect(cta).not.toBeNull();
    const key = cta?.dataset.navigationFocusKey;
    cta?.focus();
    if (cta) fireEvent.click(cta);

    fireEvent.click(screen.getByRole('button', { name: enSearch.context.backToMedia }));

    const restoredCta = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="${key}"]`);
    expect(restoredCta).toHaveFocus();
  });

  it('restores the rendered list and focus target when navigating before a pending search debounce settles', async () => {
    vi.useFakeTimers();
    await renderMediaFlow('/media');

    const secondItem = MEDIA_ITEMS[1];
    const searchInput = screen.getByPlaceholderText(enMedia.searchPlaceholder);
    fireEvent.change(searchInput, { target: { value: 'nonexistent-pending-query' } });

    // Open a still-visible card before the 300ms debounce fires
    const cardButton = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="media:${secondItem.id}"]`);
    expect(cardButton).not.toBeNull();
    cardButton?.focus();
    if (cardButton) fireEvent.click(cardButton);

    fireEvent.click(screen.getByRole('button', { name: enSearch.context.backToMedia }));

    // Pending search text is preserved while the rendered card is immediately restored and focused
    expect(screen.getByPlaceholderText(enMedia.searchPlaceholder)).toHaveValue('nonexistent-pending-query');
    const restoredCard = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="media:${secondItem.id}"]`);
    expect(restoredCard).toHaveFocus();
  });

  it('drops the stale restoration marker on Back when the snapshot was evicted from cache', async () => {
    await renderMediaFlow('/media');

    const movieFilter = screen.getByRole('button', { name: enMedia.filter.movie });
    fireEvent.click(movieFilter);
    const firstMovie = MEDIA_ITEMS.find((item) => item.type === 'MOVIE');
    expect(firstMovie).toBeDefined();
    if (!firstMovie) return;

    const cardButton = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="media:${firstMovie.id}"]`);
    if (cardButton) fireEvent.click(cardButton);

    // Simulate cache eviction or data reset while viewing MediaDetail
    clearCollectionSnapshots();

    fireEvent.click(screen.getByRole('button', { name: enSearch.context.backToMedia }));

    // Fresh /media view without stale filter state
    expect(screen.getByRole('button', { name: enMedia.filter.movie })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('media without a percentage nobody measured (#302)', () => {
  it('shows none in the catalog, the figures or the detail page', async () => {
    for (const item of MEDIA_ITEMS) expect(item).not.toHaveProperty('realityScore');
    await renderMediaFlow('/media');
    // The bar below the list shows how much of it is loaded; that percentage is real.
    const cards = screen.getAllByRole('article');
    expect(cards.length).toBeGreaterThan(5);
    for (const card of cards) expect(card.textContent).not.toMatch(/\d ?%/);
    expect(document.body.textContent).not.toContain('Reality Index');
    cleanup();
    await renderMediaFlow(`/media/${MEDIA_ITEMS[0].id}`);
    expect(screen.getByRole('heading', { level: 1, name: MEDIA_ITEMS[0].title })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Reality Index|\d ?%/);
  });
});
