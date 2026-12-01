import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import i18n from '@/i18n/init';
import settingsReducer from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';

const { showToast, getAll, getStorageStats } = vi.hoisted(() => ({ showToast: vi.fn(), getAll: vi.fn(), getStorageStats: vi.fn() }));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ showToast }) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/services/dbService', () => ({ dbService: { getAll, getStorageStats } }));
import { DatabaseManager } from '@/components/DatabaseManager';

const record = (id: string, timestamp: number) => ({
  id, title: `Title ${id}`, timestamp, language: 'en', data: { id, title: `Title ${id}`, shortDescription: '', fullDescription: 'F', sources: [] },
});
const open = () => {
  const store = configureStore({ reducer: { settings: settingsReducer, ui: uiReducer } });
  return render(<Provider store={store}><DatabaseManager /></Provider>);
};

beforeEach(async () => {
  cleanup();
  vi.clearAllMocks();
  await i18n.changeLanguage('en');
  getStorageStats.mockResolvedValue({ usageBytes: 2048, totalRecords: 2, recordCounts: {} });
  getAll.mockResolvedValue([record('a', 1), record('b', 2)]);
});

describe('DatabaseManager', () => {
  it('loads once, and not again for every selection', async () => {
    open();
    const first = await screen.findByText('Title a');
    expect(getAll).toHaveBeenCalledTimes(1);
    fireEvent.click(first);
    fireEvent.click(screen.getAllByText('Title b')[0]);
    await waitFor(() => expect(screen.getAllByText('Title b').length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(getAll).toHaveBeenCalledTimes(1);
  });

  it('shows the measured size and number, and no quota', async () => {
    const { container } = open();
    await screen.findByText('Title a');
    expect(container.textContent).toMatch(/2(\.0+)? ?KB/);
    expect(container.textContent).not.toMatch(/50 MB|v3\.0/);
  });

  it('says that the database could not be opened', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    getAll.mockRejectedValue(new Error('blocked'));
    open();
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('The database could not be opened.', 'error'));
  });
});
