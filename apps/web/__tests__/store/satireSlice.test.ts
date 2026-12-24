import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import satireReducer, {
  cancelSatire,
  createSatireId,
  loadOfflineSpecimen,
  resetSatire,
  generateSatire,
  saveSatireToVault,
  type SatireState,
} from '../../store/slices/satireSlice';

vi.mock('../../services/aiOrchestrationService', () => ({
  generateSatireRouted: vi.fn(),
  aiConfigFromSettings: vi.fn(() => ({ provider: 'gemini' })),
}));

vi.mock('../../services/dbService', () => ({
  dbService: { saveSatire: vi.fn() },
}));

import { aiConfigFromSettings, generateSatireRouted } from '../../services/aiOrchestrationService';
import { dbService } from '../../services/dbService';

const getInitialState = () => satireReducer(undefined, { type: '@@INIT' });

describe('satireSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initial state', () => {
    it('starts with idle status and null persisted fields', () => {
      const state = getInitialState();
      expect(state.status).toBe('idle');
      expect(state.data).toBeNull();
      expect(state.error).toBeNull();
      expect(state.format).toBeNull();
      expect(state.params).toBeNull();
    });
  });

  describe('resetSatire', () => {
    it('resets data, format, params, and status to initial state', () => {
      const stateWithData: SatireState = {
        data: { title: 'Test', content: 'Content' },
        status: 'succeeded',
        error: null,
        requestId: 'r1',
        format: 'FORUM',
        params: { subject: 'CATS', archetype: 'CYBER', paranoia: 75, format: 'FORUM' },
        generation: 2,
      };
      const next = satireReducer(stateWithData, resetSatire());
      expect(next).toEqual(getInitialState());
    });
  });

  describe('generateSatire lifecycle', () => {
    const params = { subject: 'SOCKS', archetype: 'BIO', paranoia: 82, format: 'FORUM' as const };
    const arg = { language: 'en' as const, options: {}, format: 'LEAK' as const, params };
    const pending = (id: string, state = getInitialState()) => satireReducer(state, generateSatire.pending(id, arg));

    it('sets loading on pending and remembers the request', () => {
      const next = pending('r1');
      expect(next.status).toBe('loading');
      expect(next.error).toBeNull();
      expect(next.requestId).toBe('r1');
    });

    it('sets data, format, and an immutable params snapshot on fulfilled', () => {
      const mutableParams = { subject: 'SOCKS', archetype: 'BIO', paranoia: 82, format: 'FORUM' };
      const next = satireReducer(
        pending('r1'),
        generateSatire.fulfilled({ title: 'Generated Title', content: 'Generated Content' }, 'r1', { ...arg, format: 'FORUM', params: mutableParams }),
      );
      mutableParams.subject = 'MUTATED';
      expect(next.status).toBe('succeeded');
      expect(next.data?.title).toBe('Generated Title');
      expect(next.format).toBe('FORUM');
      expect(next.params).toEqual({ subject: 'SOCKS', archetype: 'BIO', paranoia: 82, format: 'FORUM' });
      expect(next.generation).toBe(1);
      expect(next.requestId).toBeNull();
    });

    it('sets error on rejected and retains previous output when regeneration fails', () => {
      const first = satireReducer(
        pending('r1'),
        generateSatire.fulfilled({ title: 'First', content: 'Body 1' }, 'r1', { ...arg, format: 'ARTICLE', params: { subject: 'CATS', archetype: 'CYBER', paranoia: 75, format: 'ARTICLE' } }),
      );
      const retrying = pending('r2', first);
      const failed = satireReducer(retrying, generateSatire.rejected(new Error('x'), 'r2', arg, 'API error occurred'));
      expect(failed.status).toBe('failed');
      expect(failed.error).toBe('API error occurred');
      expect(failed.data).toEqual({ title: 'First', content: 'Body 1' });
      expect(failed.format).toBe('ARTICLE');
      expect(failed.params).toEqual({ subject: 'CATS', archetype: 'CYBER', paranoia: 75, format: 'ARTICLE' });
      expect(failed.generation).toBe(1);
    });

    // #373: an answer that arrives after a reset, cancel, or newer request must not show up.
    it('drops the answer of a request that was reset, cancelled, or replaced', () => {
      const answer = { title: 'Stale', content: 'Old' };
      const reset = satireReducer(pending('r1'), resetSatire());
      expect(satireReducer(reset, generateSatire.fulfilled(answer, 'r1', arg))).toEqual(reset);

      const cancelledEmpty = satireReducer(pending('r1'), cancelSatire());
      expect(cancelledEmpty.status).toBe('idle');
      expect(satireReducer(cancelledEmpty, generateSatire.fulfilled(answer, 'r1', arg))).toEqual(cancelledEmpty);

      const replaced = pending('r2', pending('r1'));
      const after = satireReducer(replaced, generateSatire.fulfilled(answer, 'r1', arg));
      expect(after.data).toBeNull();
      expect(after.status).toBe('loading');
      expect(satireReducer(replaced, generateSatire.rejected(new Error('x'), 'r1', arg, 'late')).status).toBe('loading');
    });

    it('restores succeeded status without error when a regeneration is cancelled or aborted', () => {
      const first = satireReducer(
        pending('r1'),
        generateSatire.fulfilled({ title: 'Keep Me', content: 'Body' }, 'r1', { ...arg, format: 'FORUM', params }),
      );
      const loadingAgain = pending('r2', first);

      const cancelled = satireReducer(loadingAgain, cancelSatire());
      expect(cancelled.status).toBe('succeeded');
      expect(cancelled.error).toBeNull();
      expect(cancelled.data).toEqual({ title: 'Keep Me', content: 'Body' });
      expect(cancelled.requestId).toBeNull();

      const abortedAction = {
        ...generateSatire.rejected(new Error('Aborted'), 'r2', arg),
        meta: { ...generateSatire.rejected(new Error('Aborted'), 'r2', arg).meta, aborted: true },
      };
      const aborted = satireReducer(loadingAgain, abortedAction);
      expect(aborted.status).toBe('succeeded');
      expect(aborted.error).toBeNull();
      expect(aborted.data).toEqual({ title: 'Keep Me', content: 'Body' });
    });
  });

  describe('createSatireId', () => {
    it('uses crypto.randomUUID when available and never collides in the same millisecond', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
      const ids = new Set(Array.from({ length: 20 }, () => createSatireId()));
      expect(ids.size).toBe(20);
      for (const id of ids) {
        expect(id).toMatch(/^satire_/);
      }
    });

    it('falls back to a collision-resistant sequence when crypto.randomUUID is unavailable', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
      const originalCrypto = globalThis.crypto;
      Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
      try {
        const ids = new Set(Array.from({ length: 10 }, () => createSatireId()));
        expect(ids.size).toBe(10);
      } finally {
        Object.defineProperty(globalThis, 'crypto', { value: originalCrypto, configurable: true });
      }
    });
  });

  describe('async thunks', () => {
    const mockStore = () =>
      configureStore({
        reducer: { satire: satireReducer, settings: () => ({ config: {} }) },
      });

    it('generateSatire resolves with satire data', async () => {
      vi.mocked(generateSatireRouted).mockResolvedValue({
        title: 'Satire Title',
        content: 'Satire body',
      });
      const store = mockStore();
      await store.dispatch(
        generateSatire({
          language: 'de',
          options: { topic: 'flat earth', archetype: 'prophet' },
          format: 'LEAK',
          params: { subject: 'CLOUDS', archetype: 'ANCIENT', paranoia: 60, format: 'LEAK' },
        })
      );
      const state = store.getState().satire;
      expect(state.status).toBe('succeeded');
      expect(state.data?.title).toBe('Satire Title');
      expect(state.params).toEqual({ subject: 'CLOUDS', archetype: 'ANCIENT', paranoia: 60, format: 'LEAK' });
    });

    it('generateSatire rejects on orchestration error', async () => {
      vi.mocked(generateSatireRouted).mockRejectedValue(new Error('Satire failed'));
      const store = mockStore();
      await store.dispatch(
        generateSatire({ language: 'en', options: {}, format: 'ARTICLE' })
      );
      expect(store.getState().satire.status).toBe('failed');
      expect(store.getState().satire.error).toBe('Satire failed');
    });

    it('keeps the model that wrote the satire', async () => {
      const madeBy = { provider: 'openrouter', model: 'a/m', host: 'Example Host', costUsd: 0 } as const;
      await mockStore().dispatch(saveSatireToVault({ satire: { title: 'T', content: 'C', madeBy } }));
      expect(dbService.saveSatire).toHaveBeenCalledWith(expect.objectContaining({ madeBy }));
    });

    it('saveSatireToVault produces unique IDs for rapid same-millisecond saves so records never overwrite', async () => {
      vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
      const savedRecords = new Map<string, unknown>();
      vi.mocked(dbService.saveSatire).mockImplementation(async (item) => {
        savedRecords.set(item.id, item);
      });
      const store = mockStore();
      await Promise.all([
        store.dispatch(
          saveSatireToVault({
            satire: { title: 'First', content: 'C1' },
            params: { subject: 'CATS', archetype: 'CYBER', paranoia: 75, format: 'LEAK' },
          })
        ),
        store.dispatch(
          saveSatireToVault({
            satire: { title: 'Second', content: 'C2' },
            params: { subject: 'SOCKS', archetype: 'BIO', paranoia: 90, format: 'FORUM' },
          })
        ),
      ]);
      expect(savedRecords.size).toBe(2);
      const records = [...savedRecords.values()] as Array<{ title: string; fictional?: boolean }>;
      expect(records.map((r) => r.title)).toEqual(expect.arrayContaining(['First', 'Second']));
      expect(records.every((r) => r.fictional === true)).toBe(true);
    });

    it('saveSatireToVault omits params when saving a reopened paramless legacy artifact', async () => {
      vi.mocked(dbService.saveSatire).mockResolvedValue(undefined);
      const store = mockStore();
      const result = await store.dispatch(
        saveSatireToVault({
          satire: { title: 'Legacy Without Params', content: 'Original text' },
          params: undefined,
        }),
      );
      expect(result.meta.requestStatus).toBe('fulfilled');
      expect(result.payload).toMatchObject({
        title: 'Legacy Without Params',
        content: 'Original text',
        fictional: true,
      });
      expect((result.payload as { params?: unknown }).params).toBeUndefined();
      expect(vi.mocked(dbService.saveSatire)).toHaveBeenCalledWith(
        expect.not.objectContaining({ params: expect.anything() }),
      );
    });

    it('saveSatireToVault rejects when db save fails', async () => {
      vi.mocked(dbService.saveSatire).mockRejectedValue(new Error('DB error'));
      const store = mockStore();
      const result = await store.dispatch(
        saveSatireToVault({
          satire: { title: 'T', content: 'C' },
          params: { subject: 'test', archetype: 'prophet', paranoia: 3 },
        })
      );
      expect(result.meta.requestStatus).toBe('rejected');
      expect(result.payload).toBe('DB error');
    });

    it('forwards RTK thunk AbortSignal into aiConfigFromSettings / generateSatireRouted', async () => {
      vi.mocked(generateSatireRouted).mockResolvedValue({ title: 'Broadcast', content: 'Signal' });
      const store = mockStore();
      await store.dispatch(
        generateSatire({
          language: 'en',
          options: { topic: 'Time Zones' },
          format: 'BROADCAST',
          params: { subject: 'TIME', archetype: 'BIO', paranoia: 91, format: 'BROADCAST' },
        }),
      );
      expect(store.getState().satire.format).toBe('BROADCAST');
      expect(aiConfigFromSettings).toHaveBeenCalledWith(expect.anything(), { signal: expect.any(AbortSignal) });
      expect(generateSatireRouted).toHaveBeenCalledTimes(1);
    });
  });

  describe('loadOfflineSpecimen', () => {
    it('loads a curated specimen offline, clears prior error, stores immutable params, and bumps generation', () => {
      const failedState: SatireState = {
        data: null,
        status: 'failed',
        error: 'OFFLINE',
        requestId: 'r-old',
        format: null,
        params: null,
        generation: 1,
      };
      const params = { subject: 'TIME', archetype: 'BIO', paranoia: 91, format: 'BROADCAST' };
      const next = satireReducer(
        failedState,
        loadOfflineSpecimen({
          data: { title: 'Midnight Frequency', content: 'Transcript body' },
          format: 'BROADCAST',
          params,
        }),
      );
      params.subject = 'MUTATED';
      expect(next.status).toBe('succeeded');
      expect(next.error).toBeNull();
      expect(next.requestId).toBeNull();
      expect(next.format).toBe('BROADCAST');
      expect(next.params).toEqual({ subject: 'TIME', archetype: 'BIO', paranoia: 91, format: 'BROADCAST' });
      expect(next.generation).toBe(2);
    });
  });
});
