import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PersistentStorage } from '@/components/settings/PersistentStorage';
import i18n from '@/i18n/init';
import en from '@/locales/en/settings.json';
import { askOnceAfterSaving, storageState } from '@/services/persistentStorage';

const persist = vi.fn();
const persisted = vi.fn();

beforeEach(async () => {
  localStorage.clear();
  persist.mockReset().mockResolvedValue(true);
  persisted.mockReset().mockResolvedValue(false);
  vi.stubGlobal('navigator', { ...navigator, language: 'en', storage: { persist, persisted } });
  await i18n.changeLanguage('en');
});
afterEach(() => vi.unstubAllGlobals());

it('asks once after something was saved, not after every save', async () => {
  await askOnceAfterSaving();
  await askOnceAfterSaving();
  expect(persist).toHaveBeenCalledOnce();
});

it('does not ask if the browser already keeps the data', async () => {
  persisted.mockResolvedValue(true);
  await askOnceAfterSaving();
  expect(persist).not.toHaveBeenCalled();
});

it('survives a browser that fails or cannot do it', async () => {
  persist.mockRejectedValue(new Error('no'));
  await expect(askOnceAfterSaving()).resolves.toBeUndefined();
  vi.stubGlobal('navigator', { language: 'en' });
  await expect(storageState()).resolves.toBe('unsupported');
});

it('says that data may be lost, and what the browser answered', async () => {
  persist.mockResolvedValueOnce(false);
  render(<PersistentStorage />);
  expect(await screen.findByText(en.storage.temporary)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: en.storage.ask }));
  expect(await screen.findByText(en.storage.refused)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: en.storage.ask }));
  expect(await screen.findByText(en.storage.persistent)).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull();
});
