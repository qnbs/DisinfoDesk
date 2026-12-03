import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { DatabaseManager } from '@/components/DatabaseManager';
import { ToastProvider } from '@/contexts/ToastContext';
import settingsReducer from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';
import enVault from '@/locales/en/vault.json';
import deVault from '@/locales/de/vault.json';
import enSatire from '@/locales/en/satire.json';
import { dbService } from '@/services/dbService';

const SATIRE_RECORD = {
  id: 'satire-1',
  title: 'Operation Pigeon Mesh',
  content: 'A clearly fictional satire specimen for testing.',
  fictional: true as const,
  timestamp: 1_765_000_000_000,
};

vi.mock('@/services/dbService', () => ({
  dbService: {
    getStorageStats: vi.fn(),
    getAll: vi.fn(),
    deleteBatch: vi.fn(),
    put: vi.fn(),
    exportFullDatabase: vi.fn(),
  },
}));

const renderVault = async (language: 'en' | 'de') => {
  await i18n.changeLanguage(language);
  const store = configureStore({ reducer: { ui: uiReducer, settings: settingsReducer } });
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <ToastProvider>
          <DatabaseManager />
        </ToastProvider>
      </MemoryRouter>
    </Provider>,
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(dbService.getStorageStats).mockResolvedValue({
    usageBytes: 2048,
    recordCounts: { analyses: 0, media_analyses: 0, chats: 0, satires: 1, app_state: 0, blob_storage: 0 },
    totalRecords: 1,
    encrypted: true,
    compressionRatio: 1,
  });
  vi.mocked(dbService.getAll).mockImplementation(async (storeName: string) =>
    storeName === 'satires' ? [SATIRE_RECORD] : [],
  );
  vi.mocked(dbService.put).mockResolvedValue(undefined);
  vi.mocked(dbService.deleteBatch).mockResolvedValue(undefined);
});

afterEach(cleanup);

describe('DatabaseManager (The Vault #381)', () => {
  it('renders localized bank tabs, disables Delete when nothing is selected, and closes inspector without calling history.back()', async () => {
    const historyBackSpy = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    await renderVault('en');

    const tablist = screen.getByRole('tablist', { name: enVault.directory });
    expect(within(tablist).getAllByRole('tab')).toHaveLength(4);

    const deleteBtn = screen.getByRole('button', { name: enVault.purge });
    expect(deleteBtn).toBeDisabled();

    // Switch to Satire bank and select the saved satire record
    fireEvent.click(within(tablist).getByRole('tab', { name: new RegExp(enVault.tabs.satires) }));
    const recordBtn = await screen.findByRole('button', { name: /^Operation Pigeon Mesh/ });
    fireEvent.click(recordBtn);

    // Inspector opens immediately (no fake 600ms decrypt overlay) with fictional satire stamp
    expect(screen.getByText(enSatire.ui.fictionalStamp)).toBeInTheDocument();
    expect(screen.queryByText(/DECRYPTING_SHARD/i)).toBeNull();
    expect(screen.getByRole('button', { name: `${enVault.purge} (1)` })).toBeEnabled();

    // Mobile close button closes the inspector in-place instead of calling window.history.back()
    fireEvent.click(screen.getByRole('button', { name: enVault.closePanel }));
    expect(historyBackSpy).not.toHaveBeenCalled();
    expect(screen.getByText(enVault.awaiting)).toBeInTheDocument();
    historyBackSpy.mockRestore();
  });

  it('renders German localization across Vault banks, empty state, and controls', async () => {
    await renderVault('de');
    expect(screen.getByRole('tablist', { name: deVault.directory })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(deVault.empty)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: deVault.export })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(deVault.searchPlaceholder)).toBeInTheDocument();
  });
});
