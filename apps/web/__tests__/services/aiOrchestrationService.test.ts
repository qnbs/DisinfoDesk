import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  aiConfigFromSettings,
  analyzeTheoryRouted,
  analyzeTheoryRecord,
  generateSatireRouted,
  enhanceTheoryContentRouted,
  generateTheoryImageRouted,
  storedAnalysis,
} from '../../services/aiOrchestrationService';
import type { AnalysisExecution, AppSettings, Theory } from '../../types';

vi.mock('../../services/geminiService', () => ({
  analyzeTheoryWithGemini: vi.fn(),
  enhanceTheoryContent: vi.fn(),
  generateSatireTheory: vi.fn(),
  generateTheoryImage: vi.fn(),
}));

vi.mock('../../services/aiProviderService', () => ({
  callProvider: vi.fn(),
}));

vi.mock('../../services/chromeBuiltInService', () => ({
  generateChromeBuiltInText: vi.fn(),
}));


vi.mock('../../services/dbService', () => ({
  dbService: {
    getAnalysis: vi.fn().mockResolvedValue(null),
    saveAnalysis: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../../services/aiCostService', () => ({
  checkRateLimit: vi.fn(),
  trackCost: vi.fn(),
}));

import {
  analyzeTheoryWithGemini,
  enhanceTheoryContent,
  generateSatireTheory,
  generateTheoryImage,
} from '../../services/geminiService';
import { callProvider } from '../../services/aiProviderService';
import { checkRateLimit, trackCost } from '../../services/aiCostService';
import { dbService } from '../../services/dbService';

const baseSettings: AppSettings = {
  aiProvider: 'gemini',
  aiTemperature: 0.5,
  aiModelVersion: 'gemini-2.0-flash',
  ollamaEndpoint: 'http://localhost:11434',
  thinkingBudget: 1024,
} as AppSettings;

const mockTheory: Theory = {
  id: 'test-theory',
  title: 'Test Theory',
  shortDescription: 'Short desc',
  category: 'Modern Myths',
  dangerLevel: 'Low',
  popularity: 50,
  originYear: '2020',
  tags: [],
  imageUrl: '',
};

describe('aiOrchestrationService', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { dbService } = await import('../../services/dbService');
    vi.mocked(dbService.getAnalysis).mockResolvedValue(undefined);
    vi.mocked(dbService.saveAnalysis).mockResolvedValue(undefined);
  });

  describe('aiConfigFromSettings', () => {
    it('maps settings to orchestration config', () => {
      const config = aiConfigFromSettings(baseSettings, { forceRefresh: true });
      expect(config.provider).toBe('gemini');
      expect(config.model).toBe('gemini-2.0-flash');
      expect(config.forceRefresh).toBe(true);
      expect(config.ollamaEndpoint).toBe('http://localhost:11434');
    });
  });

  describe('analyzeTheoryRouted', () => {
    it('delegates to gemini service when provider is gemini', async () => {
      const detail = {
        ...mockTheory,
        fullDescription: 'Full',
        originStory: 'Origin',
        debunking: 'Debunk',
        scientificConsensus: 'Consensus',
        sources: [],
      };
      vi.mocked(analyzeTheoryWithGemini).mockResolvedValue(detail);

      const result = await analyzeTheoryRouted(mockTheory, 'en', aiConfigFromSettings(baseSettings));

      expect(analyzeTheoryWithGemini).toHaveBeenCalled();
      expect(callProvider).not.toHaveBeenCalled();
      expect(result.fullDescription).toBe('Full');
    });

    it('uses callProvider for xai', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: JSON.stringify({
          fullDescription: 'XAI analysis',
          originStory: 'O',
          debunking: 'D',
          scientificConsensus: 'S',
          sources: [],
        }),
        model: 'grok-2',
        provider: 'xai',
      });

      const result = await analyzeTheoryRouted(
        mockTheory,
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result.fullDescription).toBe('XAI analysis');
    });

    it('an analysis by rules does not replace a stored one by a model', async () => {
      const { dbService } = await import('../../services/dbService');
      const config = { ...aiConfigFromSettings(baseSettings), hybridExecutionMode: 'heuristics-only' as const };
      const theory = { ...mockTheory, shortDescription: 'The 1969 moon landing was filmed in a studio by the government.' };
      const storedBy = (actualEngine: string) => ({ id: mockTheory.id, language: 'en', data: { id: mockTheory.id, sources: [] }, execution: { actualEngine } });

      vi.mocked(dbService.getAnalysis).mockResolvedValue(storedBy('cloud-api') as never);
      const { execution } = await analyzeTheoryRecord(theory, 'en', config);
      expect(execution?.actualEngine).toBe('deterministic-heuristic');
      expect(dbService.saveAnalysis).not.toHaveBeenCalled();

      // Written before results recorded who made them.
      const oldest = (provenance: string) => ({ id: mockTheory.id, language: 'en', data: { id: mockTheory.id, sources: [{ title: 'S', provenance }] } });
      vi.mocked(dbService.getAnalysis).mockResolvedValue(oldest('SUGGESTED') as never);
      await analyzeTheoryRecord(theory, 'en', config);
      expect(dbService.saveAnalysis).not.toHaveBeenCalled();

      vi.mocked(dbService.getAnalysis).mockRejectedValue(new Error('unreadable'));
      await analyzeTheoryRecord(theory, 'en', config);
      expect(dbService.saveAnalysis).not.toHaveBeenCalled();

      vi.mocked(dbService.getAnalysis).mockResolvedValue(storedBy('deterministic-heuristic') as never);
      await analyzeTheoryRecord(theory, 'en', config);
      expect(dbService.saveAnalysis).toHaveBeenCalledOnce();
      expect(analyzeTheoryWithGemini).not.toHaveBeenCalled();
    });

    it('says that the evidence is not sufficient when the rules find nothing to go by', async () => {
      const config = { ...aiConfigFromSettings(baseSettings), hybridExecutionMode: 'heuristics-only' as const };
      await expect(analyzeTheoryRecord(mockTheory, 'en', config)).rejects.toThrow('RULES_INSUFFICIENT');
    });
  });

  describe('generateSatireRouted', () => {
    it('leaves counting to the service that sends the request', async () => {
      vi.mocked(checkRateLimit).mockClear();
      vi.mocked(callProvider).mockResolvedValue({ text: '{"title":"T","content":"Text"}', model: 'grok', provider: 'xai' });
      await generateSatireRouted('en', { topic: 'Coffee' }, { provider: 'xai' });
      expect(callProvider).toHaveBeenCalled();
      expect(checkRateLimit).not.toHaveBeenCalled();
    });

    it('delegates to gemini for gemini provider', async () => {
      vi.mocked(generateSatireTheory).mockResolvedValue({
        title: 'Satire',
        content: 'Body',
      });

      const result = await generateSatireRouted(
        'en',
        { topic: 'Coffee' },
        aiConfigFromSettings(baseSettings)
      );

      expect(generateSatireTheory).toHaveBeenCalled();
      expect(result.title).toBe('Satire');
    });

    it('uses callProvider for ollama', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: JSON.stringify({ title: 'Ollama Satire', content: 'Generated locally' }),
        model: 'llama3',
        provider: 'ollama',
      });

      const result = await generateSatireRouted(
        'en',
        { topic: 'Tea' },
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'ollama' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result.title).toBe('Ollama Satire');
      expect(result.madeBy).toEqual({ provider: 'ollama', model: 'llama3' });
    });

    it.each(['{}', '{"title":"","content":""}', '{"title":"Only a title"}'])('does not name a model for a text of the app: %s', async (text) => {
      vi.mocked(callProvider).mockResolvedValue({ text, model: 'llama3', provider: 'ollama' });
      const result = await generateSatireRouted('en', undefined, aiConfigFromSettings({ ...baseSettings, aiProvider: 'ollama' }));
      expect(result.content).toMatch(/Content generation failed|could not be validated/);
      expect(result).not.toHaveProperty('madeBy');
    });
  });

  describe('enhanceTheoryContentRouted', () => {
    it('delegates to gemini enhanceTheoryContent when provider is gemini', async () => {
      vi.mocked(enhanceTheoryContent).mockResolvedValue('Expanded dossier');

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'EXPAND',
        'en',
        aiConfigFromSettings(baseSettings)
      );

      expect(enhanceTheoryContent).toHaveBeenCalledWith('Title', 'Draft', 'EXPAND', 'en', expect.any(AbortSignal));
      expect(result).toBe('Expanded dossier');
    });

    it('routes EXPAND through callProvider for xai', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'XAI expanded narrative',
        model: 'grok-2',
        provider: 'xai',
      });

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'EXPAND',
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result).toBe('XAI expanded narrative');
    });

    it('parses TAGS JSON from ollama via callProvider', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: JSON.stringify({ tags: ['alpha', 'beta'] }),
        model: 'llama3',
        provider: 'ollama',
      });

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'TAGS',
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'ollama' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result).toEqual(['alpha', 'beta']);
    });
  });

  describe('generateTheoryImageRouted', () => {
    it('delegates to gemini when provider is gemini', async () => {
      vi.mocked(generateTheoryImage).mockResolvedValue('data:image/png;base64,abc');

      const result = await generateTheoryImageRouted(
        mockTheory,
        'en',
        aiConfigFromSettings(baseSettings)
      );

      expect(generateTheoryImage).toHaveBeenCalled();
      expect(result).toBe('data:image/png;base64,abc');
    });

    it('throws IMAGE_GEMINI_ONLY for non-gemini providers', async () => {
      await expect(
        generateTheoryImageRouted(
          mockTheory,
          'en',
          aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
        )
      ).rejects.toThrow(/IMAGE_GEMINI_ONLY/);

      expect(generateTheoryImage).not.toHaveBeenCalled();
    });
  });

  describe('generateSatireRouted — chrome and local', () => {
    it('uses chrome built-in for chrome provider', async () => {
      const { generateChromeBuiltInText } = await import('../../services/chromeBuiltInService');
      vi.mocked(generateChromeBuiltInText).mockResolvedValue(
        JSON.stringify({ title: 'Chrome Satire', content: 'Generated on-device' })
      );

      const result = await generateSatireRouted(
        'en',
        { topic: 'Birds' },
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'chrome' })
      );

      expect(generateChromeBuiltInText).toHaveBeenCalled();
      expect(result.title).toBe('Chrome Satire');
    });

  });

  describe('analyzeTheoryRouted — cache and fallback', () => {
    it('returns cached analysis when available', async () => {
      const { dbService } = await import('../../services/dbService');
      const cachedDetail = {
        ...mockTheory,
        fullDescription: 'Cached',
        originStory: 'O',
        debunking: 'D',
        scientificConsensus: 'S',
        sources: [],
      };
      vi.mocked(analyzeTheoryWithGemini).mockResolvedValue(cachedDetail);
      const config = aiConfigFromSettings(baseSettings);
      const { execution } = await analyzeTheoryRecord(mockTheory, 'en', config);
      vi.mocked(analyzeTheoryWithGemini).mockClear();
      vi.mocked(dbService.getAnalysis).mockResolvedValue({
        id: mockTheory.id,
        execution,
        title: mockTheory.title,
        timestamp: Date.now(),
        language: 'en',
        data: cachedDetail,
      });

      const result = await analyzeTheoryRouted(
        mockTheory,
        'en',
        aiConfigFromSettings(baseSettings)
      );

      expect(result.fullDescription).toBe('Cached');
      expect(analyzeTheoryWithGemini).not.toHaveBeenCalled();
    });


    it('uses chrome built-in for chrome provider', async () => {
      const { generateChromeBuiltInText } = await import('../../services/chromeBuiltInService');
      vi.mocked(generateChromeBuiltInText).mockResolvedValue(
        JSON.stringify({
          fullDescription: 'Chrome analysis',
          originStory: 'C',
          debunking: 'D',
          scientificConsensus: 'S',
          sources: [{ title: 'Chrome ref' }],
        })
      );

      const result = await analyzeTheoryRouted(
        mockTheory,
        'de',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'chrome' })
      );

      expect(generateChromeBuiltInText).toHaveBeenCalled();
      expect(result.fullDescription).toBe('Chrome analysis');
    });

    it('handles invalid JSON from provider with graceful parse fallback', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'not valid json at all',
        model: 'grok-2',
        provider: 'xai',
      });

      const result = await analyzeTheoryRouted(
        mockTheory,
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(result.fullDescription).toContain('not valid json');
    });
  });

  describe('enhanceTheoryContentRouted — additional modes', () => {
    it('routes RED_TEAM through callProvider for xai', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'Red team critique',
        model: 'grok-2',
        provider: 'xai',
      });

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'RED_TEAM',
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result).toBe('Red team critique');
    });

    it('uses chrome for TAGS mode and returns empty array on invalid JSON', async () => {
      const { generateChromeBuiltInText } = await import('../../services/chromeBuiltInService');
      vi.mocked(generateChromeBuiltInText).mockResolvedValue('not-json');

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'TAGS',
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'chrome' })
      );

      expect(generateChromeBuiltInText).toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('returns empty tags when ollama returns invalid TAGS JSON', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'broken',
        model: 'llama3',
        provider: 'ollama',
      });

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'TAGS',
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'ollama' })
      );

      expect(result).toEqual([]);
    });
  });

  describe('generateSatireRouted — error fallback', () => {
    it('re-throws RATE_LIMIT errors without local fallback', async () => {
      vi.mocked(callProvider).mockRejectedValue(new Error('RATE_LIMIT exceeded'));

      await expect(
        generateSatireRouted(
          'en',
          { topic: 'Pizza' },
          aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
        )
      ).rejects.toThrow(/RATE_LIMIT/);
    });
  });
});

describe('errors', () => {
  const theory = { id: 't1', title: 'T', shortDescription: 'D' } as never;
  const config = { provider: 'anthropic', forceRefresh: true } as const;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['PROVIDER_MODEL_NOT_FOUND: x', 'PROVIDER_REFUSED', 'PROVIDER_TRUNCATED', 'MISSING_ANTHROPIC_API_KEY', 'RATE_LIMIT_EXCEEDED', 'Network down'])(
    '%s is reported and not replaced by another result',
    async (message) => {
      vi.mocked(callProvider).mockRejectedValue(new Error(message));
      await expect(analyzeTheoryRouted(theory, 'en', config)).rejects.toThrow(message);
      await expect(generateSatireRouted('en', {}, config)).rejects.toThrow(message);
    },
  );

  it('counts the cost of a call once: callProvider does it', async () => {
    vi.mocked(callProvider).mockResolvedValue({ text: '{"title":"T","content":"C"}', provider: 'anthropic', model: 'm' });
    await analyzeTheoryRouted(theory, 'en', config);
    await generateSatireRouted('en', {}, config);
    expect(trackCost).not.toHaveBeenCalled();
  });
});

describe('storedAnalysis', () => {
  beforeEach(() => void vi.clearAllMocks());

  const detail = { ...mockTheory, fullDescription: 'Stored', sources: ['Title without an address'] };
  const store = (language: string, execution?: AnalysisExecution) =>
    vi.mocked(dbService.getAnalysis).mockResolvedValue({ id: 'test-theory', title: 'T', timestamp: 1, language, data: detail, execution } as never);

  it.each(['en', 'de'])('returns the analysis with its language (%s), and sources in the current form', async (language) => {
    store(language);
    const stored = await storedAnalysis('test-theory');
    expect(stored).toMatchObject({ language, detail: { fullDescription: 'Stored' } });
    expect(stored?.detail.sources).toEqual([expect.objectContaining({ title: 'Title without an address', provenance: 'SUGGESTED' })]);
  });

  it('returns nothing if nothing is stored', async () => {
    vi.mocked(dbService.getAnalysis).mockResolvedValue(undefined);
    await expect(storedAnalysis('test-theory')).resolves.toBeNull();
  });

  it('is reused for a request in the same language only', async () => {
    vi.mocked(analyzeTheoryWithGemini).mockResolvedValue({ ...detail, fullDescription: 'New' } as never);
    const { execution } = await analyzeTheoryRecord(mockTheory, 'en', { provider: 'gemini', forceRefresh: true });
    store('en', execution);
    await expect(analyzeTheoryRouted(mockTheory, 'en', { provider: 'gemini' })).resolves.toMatchObject({ fullDescription: 'Stored' });
    store('de', execution);
    await expect(analyzeTheoryRouted(mockTheory, 'en', { provider: 'gemini' })).resolves.toMatchObject({ fullDescription: 'New' });
  });

  it('asks no provider, and passes on that the storage cannot be read', async () => {
    vi.mocked(dbService.getAnalysis).mockRejectedValue(new Error('blocked'));
    await expect(storedAnalysis('test-theory')).rejects.toThrow('blocked');
    expect(callProvider).not.toHaveBeenCalled();
    expect(analyzeTheoryWithGemini).not.toHaveBeenCalled();
  });

  it('does not prevent a new analysis if the storage cannot be read', async () => {
    vi.mocked(dbService.getAnalysis).mockRejectedValue(new Error('blocked'));
    vi.mocked(analyzeTheoryWithGemini).mockResolvedValue(detail as never);
    await expect(analyzeTheoryRouted(mockTheory, 'en', { provider: 'gemini' })).resolves.toMatchObject({ fullDescription: 'Stored' });
  });
});
