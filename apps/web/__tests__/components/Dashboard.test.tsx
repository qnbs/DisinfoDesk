/** The start page says what exists, and nothing else (#305, #306). */
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { Dashboard } from '@/components/Dashboard';
import de from '@/locales/de/dashboard.json';
import en from '@/locales/en/dashboard.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';
import { getStaticTheories } from '@/utils/theoryCatalog';

const getAll = vi.hoisted(() => vi.fn());
vi.mock('@/services/dbService', () => ({ dbService: { getAll } }));

const saved = (id: string, timestamp: number) => ({ id, title: `Analysis ${id}`, timestamp, language: 'en', data: { id: `theory-${id}` } });

async function show(language: 'de' | 'en') {
  await i18n.changeLanguage(language);
  const store = configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer } });
  store.dispatch(setLanguage(language));
  store.dispatch(syncStaticData());
  render(<Provider store={store}><MemoryRouter><Dashboard /></MemoryRouter></Provider>);
}
const section = (name: string) => within(screen.getByRole('region', { name }));

beforeEach(() => void getAll.mockReset().mockResolvedValue([]));
afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('dashboard (%s)', (language, texts) => {
  it('offers the main tasks as links', async () => {
    await show(language);
    const links = section(texts.start.title).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/factcheck', '/archive', '/chat']);
  });

  it('counts entries and references from the data, and says that nothing is reviewed', async () => {
    await show(language);
    const theories = getStaticTheories(language);
    const withReferences = theories.filter(({ references }) => references?.length).length;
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
});
