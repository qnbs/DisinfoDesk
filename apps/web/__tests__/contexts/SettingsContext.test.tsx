/** Deleting everything: order, failure, and no second deletion next to a running one. */
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsProvider, useSettings } from '@/contexts/SettingsContext';
import { clearTabItems, deleteAllData } from '@/services/localData';
import settingsReducer, { updateSetting } from '@/store/slices/settingsSlice';
import { APPEARANCE_PREFERENCE_KEY } from '@/utils/appearance';

const persistor = vi.hoisted(() => ({ pause: vi.fn(), persist: vi.fn(), flush: vi.fn().mockResolvedValue(undefined) }));
const safeStorage = vi.hoisted(() => ({ writeItem: vi.fn(), removeItem: vi.fn() }));
const collectionSnapshots = vi.hoisted(() => ({ clear: vi.fn() }));
vi.mock('@/store/store', () => ({ persistor }));
vi.mock('@/services/localData', () => ({ deleteAllData: vi.fn(), clearTabItems: vi.fn() }));
vi.mock('@/hooks/useCollectionRestoration', () => ({ clearCollectionSnapshots: collectionSnapshots.clear }));
const db = vi.hoisted(() => ({ onClearedElsewhere: vi.fn(), setAutoCleanup: vi.fn(), waitForRootSettingsWrite: vi.fn() }));
vi.mock('@/services/dbService', () => ({ dbService: db }));
vi.mock('@/utils/safeStorage', () => safeStorage);

class TestBroadcastChannel {
  static instances: TestBroadcastChannel[] = [];
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;

  constructor(readonly name: string) {
    TestBroadcastChannel.instances.push(this);
  }

  postMessage(data: unknown) {
    TestBroadcastChannel.instances
      .filter((channel) => channel !== this && channel.name === this.name)
      .forEach((channel) => queueMicrotask(() => channel.onmessage?.({ data } as MessageEvent<unknown>)));
  }

  close() {
    TestBroadcastChannel.instances = TestBroadcastChannel.instances.filter((channel) => channel !== this);
  }
}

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
  TestBroadcastChannel.instances = [];
  vi.stubGlobal('BroadcastChannel', TestBroadcastChannel);
  persistor.flush.mockResolvedValue(undefined);
  db.waitForRootSettingsWrite.mockResolvedValue(undefined);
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
  expect(collectionSnapshots.clear).toHaveBeenCalledOnce();
  expect(clearTabItems).toHaveBeenCalledOnce();
  expect(reload).toHaveBeenCalledOnce();
});

describe('clearData', () => {
  it('stops persisting before it deletes, and reloads afterwards', async () => {
    await act(async () => { await Promise.resolve(); });
    persistor.flush.mockClear();
    deletion.mockResolvedValue([]);
    await act(async () => expect(await clearData()).toBe(true));
    expect(persistor.pause.mock.invocationCallOrder[0]).toBeLessThan(deletion.mock.invocationCallOrder[0]);
    expect(persistor.flush.mock.invocationCallOrder[0]).toBeLessThan(deletion.mock.invocationCallOrder[0]);
    expect(safeStorage.removeItem).toHaveBeenCalledWith(APPEARANCE_PREFERENCE_KEY);
    expect(collectionSnapshots.clear).toHaveBeenCalledOnce();
    expect(reload).toHaveBeenCalledOnce();
    expect(persistor.persist).not.toHaveBeenCalled();
  });

  it('waits for pending persistence before deletion and suppresses its stale appearance-hint continuation', async () => {
    await act(async () => { await Promise.resolve(); });
    persistor.flush.mockClear();
    safeStorage.writeItem.mockClear();
    let finishAppearanceFlush!: () => void;
    let finishClearFlush!: () => void;
    persistor.flush
      .mockReturnValueOnce(new Promise<void>((resolve) => { finishAppearanceFlush = resolve; }))
      .mockReturnValueOnce(new Promise<void>((resolve) => { finishClearFlush = resolve; }));
    deletion.mockResolvedValue([]);

    await act(async () => {
      store.dispatch(updateSetting({ key: 'appearancePreference', value: 'light' }));
      await Promise.resolve();
    });
    expect(persistor.flush).toHaveBeenCalledOnce();

    let clearing!: Promise<boolean>;
    await act(async () => {
      clearing = clearData();
      await Promise.resolve();
    });
    expect(persistor.flush).toHaveBeenCalledTimes(2);
    expect(deletion).not.toHaveBeenCalled();

    await act(async () => {
      finishAppearanceFlush();
      await Promise.resolve();
    });
    expect(safeStorage.writeItem).not.toHaveBeenCalled();
    expect(deletion).not.toHaveBeenCalled();

    await act(async () => {
      finishClearFlush();
      await expect(clearing).resolves.toBe(true);
    });
    expect(persistor.flush).toHaveBeenCalledTimes(2);
    expect(safeStorage.writeItem).not.toHaveBeenCalled();
    expect(deletion.mock.invocationCallOrder[0]).toBeGreaterThan(persistor.flush.mock.invocationCallOrder[1]);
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

it('synchronizes an appearance choice across tabs without replacing their other settings', async () => {
  const firstStore = configureStore({ reducer: { settings: settingsReducer } });
  const secondStore = configureStore({ reducer: { settings: settingsReducer } });
  secondStore.dispatch(updateSetting({ key: 'aiProvider', value: 'ollama' }));
  const wrap = (target: typeof firstStore) => ({ children }: { children: ReactNode }) => (
    <Provider store={target}><SettingsProvider>{children}</SettingsProvider></Provider>
  );
  const first = renderHook(useSettings, { wrapper: wrap(firstStore) });
  const second = renderHook(useSettings, { wrapper: wrap(secondStore) });

  act(() => first.result.current.updateSetting('appearancePreference', 'light'));
  await waitFor(() => expect(secondStore.getState().settings.config.appearancePreference).toBe('light'));
  expect(secondStore.getState().settings.config.aiProvider).toBe('ollama');

  first.unmount();
  second.unmount();
});

it('preserves the bootstrap hint when the settings write fails behind a successful flush', async () => {
  await act(async () => {});
  safeStorage.writeItem.mockClear();
  db.waitForRootSettingsWrite.mockRejectedValueOnce(new Error('Synthetic IndexedDB quota error'));

  await act(async () => { store.dispatch(updateSetting({ key: 'appearancePreference', value: 'system' })); });
  expect(safeStorage.writeItem).not.toHaveBeenCalled();
  expect(store.getState().settings.logs).toEqual(expect.arrayContaining([
    expect.objectContaining({ type: 'error', message: expect.stringContaining('[PERSISTENCE_FLUSH_FAILED]') }),
  ]));

  await act(async () => { store.dispatch(updateSetting({ key: 'appearancePreference', value: 'dark' })); });
  expect(safeStorage.removeItem).toHaveBeenLastCalledWith(APPEARANCE_PREFERENCE_KEY);
  expect(safeStorage.writeItem).not.toHaveBeenCalled();
});
