/** The start page is the situation report of the console, and says what exists, and nothing else (#302, #305, #306). */
import { CATALOG_REFERENCES } from '@/data/references';
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { Dashboard } from '@/components/Dashboard';
import { TIERS, countTiers, tierName, tiersOf } from '@/components/dashboard/catalog';
import * as globeRender from '@/components/dashboard/globeRender';
import { CATALOG_PLACES } from '@/data/places';
import { APP_VERSION } from '@/config/appInfo';
import de from '@/locales/de/dashboard.json';
import en from '@/locales/en/dashboard.json';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import { getStaticTheories } from '@/utils/theoryCatalog';

const getAll = vi.hoisted(() => vi.fn());
vi.mock('@/services/dbService', () => ({ dbService: { getAll } }));
const hasProviderKey = vi.hoisted(() => vi.fn());
vi.mock('@/services/secureApiKeyService', () => ({ secureApiKeyService: { hasProviderKey } }));

const saved = (id: string, timestamp: number) => ({ id, title: `Analysis ${id}`, timestamp, language: 'en', data: { id: `theory-${id}` } });

async function show(language: 'de' | 'en', reducedMotion = false) {
  await i18n.changeLanguage(language);
  const store = configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer } });
  store.dispatch(setLanguage(language));
  if (reducedMotion) store.dispatch(updateSetting({ key: 'reducedMotion', value: true }));
  store.dispatch(syncStaticData());
  render(<Provider store={store}><MemoryRouter><Dashboard /></MemoryRouter></Provider>);
}
const section = (name: string) => within(screen.getByRole('region', { name }));

beforeEach(() => {
  getAll.mockReset().mockResolvedValue([]);
  hasProviderKey.mockReset().mockResolvedValue(false);
});
afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('dashboard (%s)', (language, texts) => {
  it('opens every part of the app from the command deck, the claim check first', async () => {
    await show(language);
    const links = section(texts.deck.title).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/factcheck', '/dangerous', '/virality', '/chat', '/archive', '/authors', '/media', '/satire', '/settings']);
  });

  it('shows the state of the app as it is: connection, provider, key, catalog, version', async () => {
    const status = async () => {
      await show(language);
      return within(screen.getByRole('list', { name: texts.status.label }));
    };
    let strip = await status();
    // Going offline and the settled key check are announced.
    expect(screen.getByRole('list', { name: texts.status.label })).toHaveAttribute('aria-live', 'polite');
    expect(await strip.findByText(texts.status.missing)).toBeInTheDocument();
    expect(strip.getByText(texts.status.online)).toBeInTheDocument();
    expect(strip.getByText('Google Gemini')).toBeInTheDocument();
    expect(strip.getByText(APP_VERSION)).toBeInTheDocument();
    expect(hasProviderKey).toHaveBeenCalledWith('gemini');
    cleanup();
    hasProviderKey.mockResolvedValue(true);
    strip = await status();
    expect(await strip.findByText(texts.status.stored)).toBeInTheDocument();
  });

  it('places the runtime status summary after the Catalog Globe and before the Command Deck in reading order (#383)', async () => {
    await show(language);
    const globe = screen.getByRole('region', { name: texts.globe.title });
    const status = screen.getByRole('list', { name: texts.status.label });
    const deck = screen.getByRole('region', { name: texts.deck.title });

    expect(globe.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(status.compareDocumentPosition(deck) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('colours the globe by the levels of the data and counts the severe share from them', async () => {
    await show(language);
    const theories = getStaticTheories(language);
    const ratedCount = theories.filter((theory) => Boolean(theory.dangerLevel)).length;
    const tiers = tiersOf(theories);
    expect(tiers).toHaveLength(ratedCount);
    const counts = countTiers(tiers);
    const legend = section(texts.globe.title);
    for (const tier of TIERS) {
      expect(legend.getByText(tierName(tier, language)).nextElementSibling?.textContent).toBe(String(counts[tier]));
    }
    const share = Math.round(((counts.high + counts.extreme) / tiers.length) * 100);
    expect(section(texts.gauge.title).getByText(`${share} %`)).toBeInTheDocument();
  });

  it('places on the globe only the entries whose text names a place, and links each of them', async () => {
    await show(language);
    const located = Object.keys(CATALOG_PLACES).sort();
    const links = section(texts.globe.title).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href')).sort()).toEqual(located.map((id) => `/archive/${id}`).sort());
    for (const link of links) {
      const id = link.getAttribute('href')?.replace('/archive/', '') ?? '';
      expect(link).toHaveTextContent(CATALOG_PLACES[id].name[language]);
    }
  });

  it('counts entries and references from the data, and says that nothing is reviewed', async () => {
    await show(language);
    const theories = getStaticTheories(language);
    const withReferences = theories.filter(({ id }) => CATALOG_REFERENCES[id]).length;
    const values = section(texts.content.title).getAllByRole('definition').map(({ textContent }) => textContent);
    expect(values).toEqual([String(theories.length), String(withReferences), texts.content.none]);
    expect(withReferences).toBeLessThan(theories.length);
  });

  it('lists the latest saved analyses, newest first, five at most', async () => {
    const ids: Record<string, number[]> = { analyses: [1, 3, 5, 6], media_analyses: [2, 4] };
    getAll.mockImplementation(async (store: string) => ids[store].map((n) => saved(String(n), n)));
    await show(language);
    const items = await section(texts.recent.title).findAllByRole('listitem');
    const links = items.map((item) => within(item).getByRole('link'));
    expect(links.map(({ textContent }) => textContent)).toEqual([6, 5, 4, 3, 2].map((n) => `Analysis ${n}`));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/archive/theory-6', '/archive/theory-5', '/media/4', '/archive/theory-3', '/media/2']);
  });

  it('says so if nothing is saved, or if it cannot be read', async () => {
    await show(language);
    expect(await section(texts.recent.title).findByText(texts.recent.empty)).toBeInTheDocument();
    cleanup();
    getAll.mockRejectedValue(new Error('blocked'));
    await show(language);
    expect(await section(texts.recent.title).findByText(texts.recent.unavailable)).toBeInTheDocument();
  });

  it('provides 44px place-list disclosure/links and reduced-motion guards across situation panels (#383, #221)', async () => {
    await show(language);
    const globeRegion = screen.getByRole('region', { name: texts.globe.title });
    expect(globeRegion.className).toContain('motion-reduce:animate-none');
    expect(globeRegion.className).toContain('motion-reduce:opacity-100');

    const summary = globeRegion.querySelector('summary') as HTMLElement;
    expect(summary.className).toContain('min-h-11');

    const firstLink = within(globeRegion).getAllByRole('link')[0];
    expect(firstLink.className).toContain('min-h-11');

    const gaugeRegion = screen.getByRole('region', { name: texts.gauge.title });
    expect(gaugeRegion.querySelector('path.motion-reduce\\:transition-none')).not.toBeNull();
  });

  it('respects app-level reducedMotion setting in ConsolePanel entrance state (#383)', async () => {
    await show(language, true);
    const globeRegion = screen.getByRole('region', { name: texts.globe.title });
    expect(globeRegion.className).toContain('opacity-100');
    expect(globeRegion.className).not.toContain('animate-fade-in-up');
    expect(globeRegion.className).not.toContain('opacity-0');
    expect(globeRegion.style.animationDelay).toBe('');
  });

  it('keeps keyboard-focused place highlight active when mouse hover ends (#383)', async () => {
    const ctx = new Proxy({} as CanvasRenderingContext2D, {
      get: (_target, key) => key === 'createRadialGradient'
        ? () => ({ addColorStop: () => undefined } as unknown as CanvasGradient)
        : () => undefined,
      set: () => true,
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    const drawSpy = vi.spyOn(globeRender, 'drawGlobe');

    try {
      await show(language, true);
      const links = section(texts.globe.title).getAllByRole('link');
      const [firstLink, secondLink] = links;
      const firstId = firstLink.getAttribute('href')?.replace('/archive/', '') ?? '';
      const secondId = secondLink.getAttribute('href')?.replace('/archive/', '') ?? '';

      fireEvent.focus(firstLink);
      expect(drawSpy.mock.calls.at(-1)?.[3]).toBe(firstId);

      // Hovering and leaving the focused link must not clear its keyboard-driven reticle.
      fireEvent.mouseEnter(firstLink);
      fireEvent.mouseLeave(firstLink);
      expect(drawSpy.mock.calls.at(-1)?.[3]).toBe(firstId);

      // Hovering another link previews it, then leaving restores the focused link highlight.
      fireEvent.mouseEnter(secondLink);
      expect(drawSpy.mock.calls.at(-1)?.[3]).toBe(secondId);
      fireEvent.mouseLeave(secondLink);
      expect(drawSpy.mock.calls.at(-1)?.[3]).toBe(firstId);

      fireEvent.blur(firstLink);
      expect(drawSpy.mock.calls.at(-1)?.[3]).toBeNull();
    } finally {
      vi.restoreAllMocks();
    }
  });
});
