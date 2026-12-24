import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MEDIA_ITEMS } from '@/data/media';

vi.mock('@/services/aiProviderService', () => ({ callProvider: vi.fn() }));
vi.mock('@/services/dbService', () => ({ dbService: { saveMediaAnalysis: vi.fn() } }));
vi.mock('@/services/geminiService', () => ({ analyzeMediaWithGemini: vi.fn() }));

import { analyzeMediaRouted } from '@/services/aiOrchestrationService';
import { callProvider } from '@/services/aiProviderService';
import { dbService } from '@/services/dbService';
import { analyzeMediaWithGemini } from '@/services/geminiService';

const item = MEDIA_ITEMS[0];
const PARTS = { plotSummary: 'Plot.', hiddenSymbolism: 'Motifs.', predictiveProgramming: 'No such claim.', realWorldParallels: 'None.' };
const MADE_BY = { provider: 'openrouter', model: 'a/m', host: 'Example Host', costUsd: 0 } as const;
const answer = (parts: object) => vi.mocked(callProvider).mockResolvedValue({ text: JSON.stringify(parts), ...MADE_BY });
const analyze = () => analyzeMediaRouted(item, 'en', { provider: 'openrouter', model: 'a/m' });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(dbService.saveMediaAnalysis).mockResolvedValue();
});

describe('the analysis of a film or a book with OpenRouter', () => {
  it('demands all parts, names the model and saves both', async () => {
    answer(PARTS);
    const expected = { ...PARTS, madeBy: MADE_BY };
    await expect(analyze()).resolves.toEqual(expected);
    const [provider, messages, config] = vi.mocked(callProvider).mock.calls[0];
    expect(provider).toBe('openrouter');
    expect(messages[0].content).toContain(item.title);
    expect(config?.schema?.schema).toMatchObject({ required: Object.keys(PARTS), additionalProperties: false });
    expect(dbService.saveMediaAnalysis).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: item.id, language: 'en', data: expected }), expect.any(AbortSignal));
    expect(analyzeMediaWithGemini).not.toHaveBeenCalled();
  });

  it.each([{ ...PARTS, plotSummary: ' ' }, { ...PARTS, plotSummary: '<script>x</script>' }, { plotSummary: 'Only the plot.' }, []])('reports and does not save an incomplete answer (%j)', async (parts) => {
    answer(parts);
    await expect(analyze()).rejects.toThrow('PROVIDER_INVALID_ANSWER');
    expect(dbService.saveMediaAnalysis).not.toHaveBeenCalled();
  });

  it('shows the analysis even if it cannot be saved', async () => {
    answer(PARTS);
    vi.mocked(dbService.saveMediaAnalysis).mockRejectedValue(new Error('full'));
    await expect(analyze()).resolves.toMatchObject(PARTS);
  });

  it('neither asks another provider instead nor hides the reason', async () => {
    vi.mocked(callProvider).mockRejectedValue(new Error('PROVIDER_NO_HOST'));
    await expect(analyze()).rejects.toThrow('PROVIDER_NO_HOST');
    await expect(analyzeMediaRouted(item, 'en', { provider: 'anthropic' })).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    expect(analyzeMediaWithGemini).not.toHaveBeenCalled();
    expect(callProvider).toHaveBeenCalledOnce();
  });
});
