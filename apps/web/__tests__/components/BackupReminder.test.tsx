import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { BackupReminder } from '@/components/dashboard/BackupReminder';
import { LAST_EXPORT_KEY, REMINDER_PAUSE_KEY } from '@/config/storageNames';
import en from '@/locales/en/dashboard.json';
import { backupDue } from '@/services/backupReminder';
import settingsReducer from '@/store/slices/settingsSlice';

const db = vi.hoisted(() => ({ countSince: vi.fn(), exportFullDatabase: vi.fn() }));
vi.mock('@/services/dbService', () => ({ dbService: db }));

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 24, 12);
const texts = en.backup;
const show = () => render(<Provider store={configureStore({ reducer: { settings: settingsReducer } })}><BackupReminder /></Provider>);

beforeEach(async () => {
  await i18n.changeLanguage('en');
  localStorage.clear();
  db.countSince.mockReset().mockImplementation(async (store: string) => (store === 'analyses' ? 3 : 0));
  db.exportFullDatabase.mockReset().mockResolvedValue(new Blob(['{}']));
  URL.createObjectURL = vi.fn(() => 'blob:copy');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('is due only with three new records and 30 days after an export or an answer', async () => {
  expect(await backupDue(NOW)).toEqual({ unsaved: 3, lastExport: null });
  localStorage.setItem(REMINDER_PAUSE_KEY, String(NOW - 29 * DAY));
  expect(await backupDue(NOW)).toBeNull();
  localStorage.setItem(REMINDER_PAUSE_KEY, String(NOW - 31 * DAY));
  localStorage.setItem(LAST_EXPORT_KEY, String(NOW - 29 * DAY));
  expect(await backupDue(NOW)).toBeNull();
  localStorage.setItem(LAST_EXPORT_KEY, String(NOW - 31 * DAY));
  expect(await backupDue(NOW)).toEqual({ unsaved: 3, lastExport: NOW - 31 * DAY });
  expect(db.countSince).toHaveBeenLastCalledWith('satires', NOW - 31 * DAY);
  db.countSince.mockResolvedValue(0);
  expect(await backupDue(NOW)).toBeNull();
});

it('saves a copy, says that it is not encrypted and does not ask again', async () => {
  const { unmount } = show();
  expect(await screen.findByText(texts.never.replace('{{count}}', '3'))).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: texts.save }));
  expect(await screen.findByText(texts.saved)).toHaveFocus();
  expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
  unmount();
  expect(await backupDue()).toBeNull();
});

it('goes away with "Later" and does not count a failed copy as one', async () => {
  const { unmount } = show();
  fireEvent.click(await screen.findByRole('button', { name: texts.notNow }));
  expect(screen.getByText(texts.later)).toHaveFocus();
  expect(await backupDue()).toBeNull();
  unmount();
  localStorage.clear();
  db.exportFullDatabase.mockRejectedValue(new Error('blocked'));
  show();
  fireEvent.click(await screen.findByRole('button', { name: texts.save }));
  expect(await screen.findByText(texts.failed)).toBeInTheDocument();
  expect(localStorage.getItem(LAST_EXPORT_KEY)).toBeNull();
});

it('stays silent if the storage cannot be read', async () => {
  db.countSince.mockRejectedValue(new Error('blocked'));
  const { container } = show();
  await vi.waitFor(() => expect(db.countSince).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});
