/**
 * Regression suite for #147: a title named by a model is a lead, never a citation.
 * Exercises the real producers (orchestration + Gemini) with mocked transports.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AIProvider, Theory, TheoryDetail } from '../../types';

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));

vi.mock('@google/genai', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@google/genai')>()),
  GoogleGenAI: class {
    models = { generateContent };
  },
}));
vi.mock('../../services/secureApiKeyService', () => ({
  secureApiKeyService: { getApiKey: vi.fn().mockResolvedValue('synthetic-test-value') },
}));
vi.mock('../../services/aiProviderService', () => ({ callProvider: vi.fn() }));
vi.mock('../../services/chromeBuiltInService', () => ({ generateChromeBuiltInText: vi.fn() }));
vi.mock('../../services/localFallbackService', () => ({
  analyzeTheoryLocally: vi.fn(),
  generateSatireLocally: vi.fn(),
  chatLocally: vi.fn(),
}));
vi.mock('../../services/aiCostService', () => ({ checkRateLimit: vi.fn(), trackCost: vi.fn() }));
vi.mock('../../services/dbService', () => ({
  dbService: { getAnalysis: vi.fn(), saveAnalysis: vi.fn() },
}));

import { analyzeTheoryRouted } from '../../services/aiOrchestrationService';
import { analyzeTheoryWithGemini } from '../../services/geminiService';
import { callProvider } from '../../services/aiProviderService';
import { generateChromeBuiltInText } from '../../services/chromeBuiltInService';
import { analyzeTheoryLocally } from '../../services/localFallbackService';
import { dbService } from '../../services/dbService';

const theory = {
  id: 't-147', title: 'Synthetic claim', shortDescription: 'Fixture', tags: [],
} as unknown as Theory;

const FABRICATED = 'Journal of Nonexistent Studies, vol. 99';

const payload = (sources: unknown) =>
  JSON.stringify({
    fullDescription: 'Body', originStory: 'O', debunking: 'D', scientificConsensus: 'S', sources,
  });

async function runRoute(provider: AIProvider, text: string, grounding: unknown[] = []): Promise<TheoryDetail> {
  vi.mocked(callProvider).mockResolvedValue({ text, model: 'm' } as never);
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
  it('never promotes a model-named title to ACADEMIC', async () => {
    const result = await runRoute(provider, payload([FABRICATED, { title: 'Untraceable Handbook' }]));
    expect(result.sources.map((s) => s.title)).toEqual([FABRICATED, 'Untraceable Handbook']);
    for (const source of result.sources) {
      expect(source.sourceType).toBe('UNKNOWN');
      expect(source.provenance).toBe('SUGGESTED');
      expect(source.url).toBeUndefined();
    }
  });

  it('does not turn a model-invented URL into a link', async () => {
    const result = await runRoute(
      provider, payload([{ title: FABRICATED, url: 'https://doi.example/10.0000/invented' }]),
    );
    expect(result.sources).toEqual([
      { title: FABRICATED, sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
    ]);
  });

  it.each([['malformed', 'not a url'], ['null', null], ['numeric', 42]])(
    'keeps the analysis when a source URL is %s',
    async (_label, url) => {
      const result = await runRoute(provider, payload([{ title: FABRICATED, url }]));
      expect(result.fullDescription).toBe('Body');
      expect(result.sources).toHaveLength(1);
    },
  );

  it('drops unusable source entries without discarding the analysis', async () => {
    const result = await runRoute(provider, payload([null, 7, '', '   ', { name: 'x' }, FABRICATED]));
    expect(result.fullDescription).toBe('Body');
    expect(result.sources.map((s) => s.title)).toEqual([FABRICATED]);
  });

  it('reclassifies legacy cached ACADEMIC entries on read', async () => {
    vi.mocked(dbService.getAnalysis).mockResolvedValue({
      id: theory.id, title: theory.title, timestamp: 1, language: 'en',
      data: { ...theory, sources: [{ title: FABRICATED, sourceType: 'ACADEMIC' }] },
    } as never);
    const result = await runRoute(provider, payload([]));
    expect(result.sources).toEqual([
      { title: FABRICATED, sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
    ]);
  });
});

describe('Gemini grounding', () => {
  it('separates retrieved pages from model suggestions', async () => {
    const result = await runRoute('gemini', payload([FABRICATED, 'Real page']), [
      { web: { title: 'Real page', uri: 'https://example.org/page' } },
    ]);
    expect(result.sources).toEqual([
      { title: 'Real page', url: 'https://example.org/page', sourceType: 'WEB', provenance: 'RETRIEVED' },
      { title: FABRICATED, sourceType: 'UNKNOWN', provenance: 'SUGGESTED' },
    ]);
  });

  it('does not treat a non-web grounding URI as retrieved', async () => {
    const result = await runRoute('gemini', payload([]), [
      { web: { title: 'Hostile', uri: 'javascript:alert(1)' } },
    ]);
    expect(result.sources).toEqual([]);
  });

  it('normalizes the cache when the Gemini service is called directly', async () => {
    vi.mocked(dbService.getAnalysis).mockResolvedValue({
      language: 'en', data: { ...theory, sources: [{ title: FABRICATED, sourceType: 'ACADEMIC' }] },
    } as never);
    const result = await analyzeTheoryWithGemini(theory, 'en');
    expect(result.sources[0]?.provenance).toBe('SUGGESTED');
  });
});

describe('local fallback', () => {
  const local = {
    fullDescription: 'L', originStory: 'O', debunking: 'D', scientificConsensus: 'S',
    sources: ['[Generated locally]'], fromFallback: true as const,
  };

  it.each<[string, AIProvider]>([['direct', 'local'], ['after failure', 'xai'], ['after Gemini failure', 'gemini']])(
    'labels the app notice as a notice, not a source (%s)',
    async (_label, provider) => {
      vi.mocked(analyzeTheoryLocally).mockResolvedValue(local);
      vi.mocked(callProvider).mockRejectedValue(new Error('offline'));
      generateContent.mockRejectedValue(new Error('offline'));
      const result = await analyzeTheoryRouted(theory, 'en', { provider });
      expect(result.sources).toEqual([
        { title: '[Generated locally]', sourceType: 'LOCAL', provenance: 'NOTICE' },
      ]);
    },
  );
});
