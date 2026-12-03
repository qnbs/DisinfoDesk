import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Theory } from '../../types';

const { analyze, satire, image } = vi.hoisted(() => ({ analyze: vi.fn(), satire: vi.fn(), image: vi.fn() }));
vi.mock('../../services/aiOrchestrationService', () => ({
  analyzeTheoryRecord: analyze, generateSatireRouted: satire, generateTheoryImageRouted: image,
}));
import { aiApi } from '../../store/api/aiApi';

const newStore = () =>
  configureStore({ reducer: { [aiApi.reducerPath]: aiApi.reducer }, middleware: (defaults) => defaults().concat(aiApi.middleware) });
const args = { theory: { id: 't1', title: 'T', shortDescription: 'D' } as Theory, language: 'en', provider: 'anthropic', model: 'm', temp: 0.4 } as const;
const ask = () => newStore().dispatch(aiApi.endpoints.analyzeTheory.initiate(args));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('aiApi', () => {
  it.each(['PROVIDER_MODEL_NOT_FOUND: x', 'PROVIDER_REFUSED', 'PROVIDER_TRUNCATED', 'Please add your Anthropic API key', 'permission denied', 'Network down'])(
    'passes the message on: %s',
    async (message) => {
      analyze.mockRejectedValue(new Error(message));
      const { error } = await ask();
      expect(error).toMatchObject({ message });
      expect(analyze).toHaveBeenCalledTimes(1);
    },
  );

  it('cleans the answer', async () => {
    const execution = { actualEngine: 'deterministic-heuristic', requestedMode: 'heuristics-only' };
    analyze.mockResolvedValue({
      detail: { ...args.theory, fullDescription: 'ok<script>alert(1)</script>', originStory: '', debunking: '', scientificConsensus: '', sources: [] },
      language: 'en', execution,
    });
    const { data } = await ask();
    expect(data?.fullDescription).toBe('ok');
    expect(data?.execution).toEqual(execution);
  });
});
