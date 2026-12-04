/** Deleting everything: order, failure, and no second deletion next to a running one. */
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider, useSettings } from '@/contexts/SettingsContext';
import { deleteAllData } from '@/services/localData';
import settingsReducer from '@/store/slices/settingsSlice';

const persistor = vi.hoisted(() => ({ pause: vi.fn(), persist: vi.fn(), flush: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/store/store', () => ({ persistor }));
vi.mock('@/services/localData', () => ({ deleteAllData: vi.fn() }));
const db = vi.hoisted(() => ({ onClearedElsewhere: vi.fn(), setAutoCleanup: vi.fn() }));
vi.mock('@/services/dbService', () => ({ dbService: db }));

const deletion = vi.mocked(deleteAllData);
const reload = vi.fn();
const confirm = vi.fn();
let clearData: () => Promise<boolean>;

const store = configureStore({ reducer: { settings: settingsReducer } });
const wrapper = ({ children }: { children: ReactNode }) => (
  <Provider store={store}><SettingsProvider>{children}</SettingsProvider></Provider>
);

beforeEach(() => {
  vi.resetAllMocks();
  persistor.flush.mockResolvedValue(undefined);
  confirm.mockReturnValue(true);
  vi.stubGlobal('confirm', confirm);
  vi.stubGlobal('alert', vi.fn());
  vi.stubGlobal('location', { ...window.location, reload });
  const { result } = renderHook(useSettings, { wrapper });
  clearData = () => result.current.clearData();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('reloads without writing anything back when another tab has deleted everything', () => {
  const [[clearedElsewhere]] = db.onClearedElsewhere.mock.calls;
  clearedElsewhere();
  expect(persistor.pause).toHaveBeenCalledOnce();
  expect(reload).toHaveBeenCalledOnce();
});

describe('clearData', () => {
  it('stops persisting before it deletes, and reloads afterwards', async () => {
    deletion.mockResolvedValue([]);
    await act(async () => expect(await clearData()).toBe(true));
    expect(persistor.pause.mock.invocationCallOrder[0]).toBeLessThan(deletion.mock.invocationCallOrder[0]);
    expect(reload).toHaveBeenCalledOnce();
    expect(persistor.persist).not.toHaveBeenCalled();
  });

  it('does nothing without a confirmation', async () => {
    confirm.mockReturnValue(false);
    await act(async () => expect(await clearData()).toBe(false));
    expect(deletion).not.toHaveBeenCalled();
    expect(persistor.pause).not.toHaveBeenCalled();
  });

  it('starts no second deletion, and asks nothing, while one is running', async () => {
    let finish!: (parts: never[]) => void;
    deletion.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    await act(async () => {
      const first = clearData();
      expect(await clearData()).toBe(false);
      finish([]);
      await first;
    });
    expect(deletion).toHaveBeenCalledOnce();
    expect(confirm).toHaveBeenCalledOnce();
  });

  it('reports a vault that could not be cleared, and can be repeated', async () => {
    deletion.mockRejectedValueOnce(new Error('blocked')).mockResolvedValueOnce([]);
    await act(async () => expect(await clearData()).toBe(false));
    expect(persistor.persist).toHaveBeenCalledOnce();
    expect(reload).not.toHaveBeenCalled();
    await act(async () => expect(await clearData()).toBe(true));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('names the parts that remain', async () => {
    deletion.mockResolvedValue(['encryptionKey'] as never);
    await act(async () => expect(await clearData()).toBe(true));
    expect(alert).toHaveBeenCalledOnce();
  });
});
