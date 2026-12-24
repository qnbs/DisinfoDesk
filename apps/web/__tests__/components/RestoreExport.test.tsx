import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import '@/i18n/init';
import { RestoreExport } from '@/components/settings/RestoreExport';
import { LAST_EXPORT_KEY } from '@/config/storageNames';
import { LanguageProvider } from '@/contexts/LanguageContext';
import en from '@/locales/en/settings.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer, { addTheory } from '@/store/slices/theoriesSlice';

const db = vi.hoisted(() => ({ idsOf: vi.fn(), addMissing: vi.fn() }));
vi.mock('@/services/dbService', () => ({ dbService: db }));

const texts = en.restore;
const own = { id: 'custom_1', title: 'Mine', shortDescription: 'From the file', category: 'C', dangerLevel: 'D', tags: [], isUserCreated: true };
const chat = (id: string) => ({ id, title: 'C', timestamp: 5, messages: [] });
const exported = {
  meta: { app: 'DisinfoDesk_Vault', version: 4, timestamp: Date.UTC(2026, 11, 1, 12) },
  chats: [chat('c1'), chat('c2')],
  settings: [{ key: 'persist:theory_data', value: JSON.stringify({ favorites: '["t4","t5"]', entitiesEn: JSON.stringify({ entities: { custom_1: own } }) }) }],
};

async function show() {
  const store = configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer } });
  store.dispatch(setLanguage('en'));
  render(<Provider store={store}><LanguageProvider><RestoreExport /></LanguageProvider></Provider>);
  await screen.findByRole('heading', { name: texts.title });
  return store;
}
const choose = (content: string) =>
  fireEvent.change(screen.getByLabelText(texts.choose, { selector: 'input' }), { target: { files: [new File([content], 'export.json')] } });

beforeEach(() => {
  localStorage.clear();
  db.idsOf.mockImplementation(async (store: string) => new Set(store === 'chats' ? ['c1'] : []));
  db.addMissing.mockResolvedValue(1);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('shows first what is new, and changes nothing before the confirmation', async () => {
  const store = await show();
  choose(JSON.stringify(exported));
  expect(await screen.findByText('Chats: 1 new, 1 already here')).toBeInTheDocument();
  expect(screen.getByText('Own entries: 1 new, 0 already here')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveFocus();
  expect(screen.getByText(/December 1, 2026/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: texts.cancel }));
  expect(db.addMissing).not.toHaveBeenCalled();
  expect(store.getState().theories.favorites).toEqual([]);
  expect(screen.getByRole('status')).toHaveFocus();
});

it('adds what is missing and keeps an own entry that was changed since', async () => {
  const store = await show();
  store.dispatch(addTheory({ lang: 'en', theory: { ...own, shortDescription: 'Changed here' } }));
  choose(JSON.stringify(exported));
  fireEvent.click(await screen.findByRole('button', { name: texts.confirm }));
  expect(await screen.findByText(texts.done.replace('{{count}}', '3'))).toBeInTheDocument();
  expect(db.addMissing).toHaveBeenCalledWith(expect.objectContaining({ chats: exported.chats }));
  const { favorites, entitiesEn } = store.getState().theories;
  expect(favorites).toEqual(['t4', 't5']);
  expect(entitiesEn.entities.custom_1.shortDescription).toBe('Changed here');
});

it('counts the file as a copy only if it has everything that is stored here', async () => {
  const restoreFile = async () => {
    await show();
    choose(JSON.stringify(exported));
    fireEvent.click(await screen.findByRole('button', { name: texts.confirm }));
    await screen.findByText(texts.done.replace('{{count}}', '4'));
    cleanup();
  };
  db.idsOf.mockImplementation(async (store: string) => new Set(store === 'satires' ? ['only-here'] : store === 'chats' ? ['c1'] : []));
  await restoreFile();
  expect(localStorage.getItem(LAST_EXPORT_KEY)).toBeNull();
  db.idsOf.mockImplementation(async (store: string) => new Set(store === 'chats' ? ['c1'] : []));
  await restoreFile();
  expect(localStorage.getItem(LAST_EXPORT_KEY)).toBe(String(exported.meta.timestamp));
});

it('touches neither entries nor favorites if the records cannot be saved', async () => {
  db.addMissing.mockRejectedValue(new Error('full'));
  const store = await show();
  choose(JSON.stringify(exported));
  fireEvent.click(await screen.findByRole('button', { name: texts.confirm }));
  expect(await screen.findByText(texts.error.FAILED)).toBeInTheDocument();
  expect(store.getState().theories.favorites).toEqual([]);
  expect(store.getState().theories.entitiesEn.entities.custom_1).toBeUndefined();
});

it('explains a wrong file and offers nothing to confirm', async () => {
  await show();
  choose('no json');
  expect(await screen.findByText(texts.error.NOT_JSON)).toBeInTheDocument();
  choose(JSON.stringify({ meta: exported.meta, chats: [chat('c1')] }));
  await waitFor(() => expect(screen.getByText(texts.nothing)).toBeInTheDocument());
  expect(screen.queryByRole('button', { name: texts.confirm })).toBeNull();
});
