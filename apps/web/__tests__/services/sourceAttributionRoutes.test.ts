/**
 * Regression suite for #147: a title named by a model is a lead, never a citation.
 * Exercises the real producers (orchestration + Gemini) with mocked transports.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AIProvider, Theory, TheoryDetail } from '@/types';

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
  HarmCategory: {},
  HarmBlockThreshold: {},
  Type: {},
  Modality: {},
  ThinkingLevel: {},
}));
vi.mock('@/services/secureApiKeyService', () => ({
  secureApiKeyService: { getApiKey: vi.fn().mockResolvedValue('synthetic-test-value') },
}));
vi.mock('@/services/aiProviderService', () => ({ callProvider: vi.fn() }));
vi.mock('@/services/chromeBuiltInService', () => ({ generateChromeBuiltInText: vi.fn() }));
vi.mock('@/services/aiCostService', () => ({ checkRateLimit: vi.fn(), trackCost: vi.fn() }));
vi.mock('@/services/dbService', () => ({
  dbService: { getAnalysis: vi.fn(), saveAnalysis: vi.fn() },
}));

import { analyzeTheoryRouted, storedAnalysis } from '@/services/aiOrchestrationService';
import { analyzeTheoryWithGemini } from '@/services/geminiService';
import { callProvider } from '@/services/aiProviderService';
import { generateChromeBuiltInText } from '@/services/chromeBuiltInService';
import { dbService } from '@/services/dbService';

const theory = {
  id: 't-147', title: 'Synthetic claim', shortDescription: 'Fixture', tags: [],
} as unknown as Theory;

const FABRICATED = 'Journal of Nonexistent Studies, vol. 99';

const payload = (sources: unknown) =>
  JSON.stringify({
    fullDescription: 'Body', originStory: 'O', evidenceAgainst: 'D', expertView: 'S', sources,
  });

async function runRoute(provider: AIProvider, text: string, grounding: unknown[] = []): Promise<TheoryDetail> {
  vi.mocked(callProvider).mockResolvedValue({ text, provider, model: 'm' } as never);
  vi.mocked(generateChromeBuiltInText).mockResolvedValue(text);
  generateContent.mockResolvedValue({
    text, candidates: [{ groundingMetadata: { groundingChunks: grounding } }],
  });
  return analyzeTheoryRouted(theory, 'en', { provider });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(dbService.getAnalysis).mockResolvedValue(undefined);
  vi.mocked(dbService.saveAnalysis).mockResolvedValue(undefined);
});

const modelRoutes: AIProvider[] = ['gemini', 'xai', 'anthropic', 'ollama', 'chrome'];

describe.each(modelRoutes)('source attribution via %s', (provider) => {
  it.each<[string, unknown]>([
    ['titles', [FABRICATED, { title: 'Untraceable Handbook' }]],
    ['invented links', [{ title: FABRICATED, url: 'https://doi.example/10.0000/invented' }]],
    ['unusable entries', [null, 7, '', { name: 'x' }]],
    ['no list at all', 'see the literature'],
  ])('lists nothing that only the model names (%s), and keeps the analysis', async (_label, sources) => {
    const result = await runRoute(provider, payload(sources));
    expect(result.fullDescription).toBe('Body');
    expect(result.sources).toEqual([]);
    expect(result.origin).toMatchObject({ provider, retrieved: false });
  });

  it('reclassifies legacy ACADEMIC entries in history and keeps them out of fresh results', async () => {
    vi.mocked(dbService.getAnalysis).mockResolvedValue({
      id: theory.id, title: theory.title, timestamp: 1, language: 'en',
      data: { ...theory, sources: [{ title: FABRICATED, sourceType: 'ACADEMIC' }] },
    } as never);
    const historical = await storedAnalysis(theory.id);
    expect(historical?.detail.sources).toEqual([
      { title: FABRICATED, sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
    ]);
    const result = await runRoute(provider, payload([]));
    expect(result.sources).toEqual([]);
  });
});

describe('Gemini grounding', () => {
  it('lists retrieved pages only', async () => {
    const result = await runRoute('gemini', payload([FABRICATED, 'Real page']), [
      { web: { title: 'Real page', uri: 'https://example.org/page' } },
    ]);
    expect(result.sources).toEqual([
      { title: 'Real page', url: 'https://example.org/page', sourceType: 'WEB', provenance: 'RETRIEVED' },
    ]);
    expect(result.origin?.retrieved).toBe(true);
  });

  it('does not treat a non-web grounding URI as retrieved', async () => {
    const result = await runRoute('gemini', payload([]), [
      { web: { title: 'Hostile', uri: 'javascript:alert(1)' } },
    ]);
    expect(result.sources).toEqual([]);
  });

  it('avoids the legacy cache when the Gemini service is called directly', async () => {
    vi.mocked(dbService.getAnalysis).mockResolvedValue({
      language: 'en', data: { ...theory, sources: [{ title: FABRICATED, sourceType: 'ACADEMIC' }] },
    } as never);
    generateContent.mockResolvedValue({ text: payload([]) });
    const result = await analyzeTheoryWithGemini(theory, 'en');
    expect(result.sources).toEqual([]);
    expect(dbService.getAnalysis).not.toHaveBeenCalled();
  });
});
