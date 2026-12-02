import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import satireReducer, {
  resetSatire,
  generateSatire,
  saveSatireToVault,
} from '../../store/slices/satireSlice';

vi.mock('../../services/aiOrchestrationService', () => ({
  generateSatireRouted: vi.fn(),
  aiConfigFromSettings: vi.fn(() => ({ provider: 'gemini' })),
}));

vi.mock('../../services/dbService', () => ({
  dbService: { saveSatire: vi.fn() },
}));

import { generateSatireRouted } from '../../services/aiOrchestrationService';
import { dbService } from '../../services/dbService';

const getInitialState = () => satireReducer(undefined, { type: '@@INIT' });

describe('satireSlice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initial state', () => {
    it('starts with idle status', () => {
      const state = getInitialState();
      expect(state.status).toBe('idle');
      expect(state.data).toBeNull();
      expect(state.error).toBeNull();
    });
  });

  describe('resetSatire', () => {
    it('resets to initial state', () => {
      // Simulate a state with data
      const stateWithData = {
        data: { title: 'Test', content: 'Content' },
        status: 'succeeded' as const,
        error: null,
      };
      const next = satireReducer(stateWithData, resetSatire());
      expect(next.data).toBeNull();
      expect(next.status).toBe('idle');
      expect(next.error).toBeNull();
    });
  });

  describe('generateSatire lifecycle', () => {
    const arg = { language: 'en' as const, options: {}, format: 'LEAK' as const };
    const pending = (id: string, state = getInitialState()) => satireReducer(state, generateSatire.pending(id, arg));

    it('sets loading on pending and remembers the request', () => {
      const next = pending('r1');
      expect(next.status).toBe('loading');
      expect(next.error).toBeNull();
      expect(next.requestId).toBe('r1');
    });

    it('sets data and its format on fulfilled', () => {
      const next = satireReducer(pending('r1'), generateSatire.fulfilled({ title: 'Generated Title', content: 'Generated Content' }, 'r1', { ...arg, format: 'FORUM' }));
      expect(next.status).toBe('succeeded');
      expect(next.data?.title).toBe('Generated Title');
      expect(next.format).toBe('FORUM');
      expect(next.requestId).toBeNull();
    });

    it('sets error on rejected', () => {
      const next = satireReducer(pending('r1'), generateSatire.rejected(new Error('x'), 'r1', arg, 'API error occurred'));
      expect(next.status).toBe('failed');
      expect(next.error).toBe('API error occurred');
    });

    // #373: an answer that arrives after a reset, or after a newer request, must not show up.
    it('drops the answer of a request that was reset or replaced', () => {
      const answer = { title: 'Stale', content: 'Old' };
      const reset = satireReducer(pending('r1'), resetSatire());
      expect(satireReducer(reset, generateSatire.fulfilled(answer, 'r1', arg))).toEqual(reset);
      const replaced = pending('r2', pending('r1'));
      const after = satireReducer(replaced, generateSatire.fulfilled(answer, 'r1', arg));
      expect(after.data).toBeNull();
      expect(after.status).toBe('loading');
      expect(satireReducer(replaced, generateSatire.rejected(new Error('x'), 'r1', arg, 'late')).status).toBe('loading');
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
        generateSatire({ language: 'de', options: { topic: 'flat earth', archetype: 'prophet' }, format: 'LEAK' })
      );
      const state = store.getState().satire;
      expect(state.status).toBe('succeeded');
      expect(state.data?.title).toBe('Satire Title');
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

    it('saveSatireToVault persists to dbService', async () => {
      vi.mocked(dbService.saveSatire).mockResolvedValue(undefined);
      const store = mockStore();
      const result = await store.dispatch(
        saveSatireToVault({
          satire: { title: 'T', content: 'C' },
          params: { subject: 'test', archetype: 'prophet', paranoia: 5 },
        })
      );
      expect(result.payload).toBe(true);
      expect(dbService.saveSatire).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'T', content: 'C' })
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
  });
});
