import { describe, it, expect, vi, beforeEach } from 'vitest';

const pipeInstance = vi.fn();

vi.mock('@xenova/transformers', () => ({
  pipeline: vi.fn(async (_task: string, _model: string, opts?: { progress_callback?: (data: unknown) => void }) => {
    opts?.progress_callback?.({ status: 'downloading', progress: 0.5, file: 'model.bin' });
    return pipeInstance;
  }),
  env: {
    allowLocalModels: false,
    useBrowserCache: true,
  },
}));

import {
  generateTextLocally,
  summarizeLocally,
  classifyLocally,
  analyzeTheoryLocally,
  chatLocally,
  generateSatireLocally,
  preloadFallbackModels,
  getLocalFallbackStatus,
  setLoadProgress,
  disposeFallbackModels,
} from '../../services/localFallbackService';

describe('localFallbackService (mocked pipelines)', () => {
  beforeEach(() => {
    disposeFallbackModels();
    pipeInstance.mockReset();
  });

  it('generates text and strips echoed prompt prefix', async () => {
    const prompt = 'Analyze this claim';
    pipeInstance.mockResolvedValue([{ generated_text: `${prompt} Local answer.` }]);

    const result = await generateTextLocally(prompt);
    expect(result.provider).toBe('local');
    expect(result.text).toBe('Local answer.');
    expect(result.fromFallback).toBe(true);
  });

  it('summarizes text via summarization pipeline', async () => {
    pipeInstance.mockResolvedValue([{ summary_text: 'Short summary.' }]);

    const result = await summarizeLocally('Long text about conspiracies.');
    expect(result.text).toBe('Short summary.');
    expect(result.model).toContain('distilbart');
  });

  it('classifies sentiment with confidence score', async () => {
    pipeInstance.mockResolvedValue([{ label: 'POSITIVE', score: 0.91 }]);

    const result = await classifyLocally('Everything is fine.');
    expect(result.text).toBe('POSITIVE');
    expect(result.confidence).toBeCloseTo(0.91);
  });

  it('builds structured theory analysis from generation pipeline', async () => {
    pipeInstance
      .mockResolvedValueOnce([{ generated_text: 'Full description text' }])
      .mockResolvedValueOnce([{ generated_text: 'Origin story text' }])
      .mockResolvedValueOnce([{ generated_text: 'Debunking text' }])
      .mockResolvedValueOnce([{ generated_text: 'Consensus text' }]);

    const result = await analyzeTheoryLocally('Flat Earth', 'They say the earth is flat.', 'en');
    expect(result.fromFallback).toBe(true);
    expect(result.fullDescription).toContain('Full description');
    expect(result.sources.length).toBeGreaterThan(0);
  });

  it('returns minimal analysis when pipeline throws', async () => {
    pipeInstance.mockRejectedValue(new Error('model load failed'));

    const result = await analyzeTheoryLocally('Test', 'Desc', 'de');
    expect(result.fullDescription).toBe('Desc');
    expect(result.sources).toEqual([]);
  });

  it('routes chat messages through text generation', async () => {
    pipeInstance.mockResolvedValue([{ generated_text: 'Chat reply' }]);

    const result = await chatLocally('Hello?', 'en');
    expect(result.text).toBeTruthy();
    expect(result.fromFallback).toBe(true);
  });

  it('splits satire output into title and content', async () => {
    pipeInstance.mockResolvedValue([{ generated_text: 'Satire Title\nLine one\nLine two' }]);

    const result = await generateSatireLocally('Moon landing', 'en');
    expect(result.title).toBe('Satire Title');
    expect(result.content).toContain('Line one');
  });

  it('forwards download progress to callback during preload', async () => {
    const progress = vi.fn();
    setLoadProgress(progress);
    pipeInstance.mockResolvedValue({});

    await preloadFallbackModels();
    expect(progress).toHaveBeenCalledWith(expect.objectContaining({ status: 'downloading', progress: 0.5 }));
    setLoadProgress(null);
  });

  it('reports loaded models after preload', async () => {
    pipeInstance.mockResolvedValue({});
    await preloadFallbackModels();

    const status = getLocalFallbackStatus();
    expect(status.modelsLoaded.length).toBeGreaterThan(0);
    expect(status.loading).toBe(false);
  });
});
