import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  aiConfigFromSettings,
  analyzeTheoryRouted,
  generateSatireRouted,
  enhanceTheoryContentRouted,
  generateTheoryImageRouted,
} from '../../services/aiOrchestrationService';
import type { AppSettings, Theory } from '../../types';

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

vi.mock('../../services/localFallbackService', () => ({
  analyzeTheoryLocally: vi.fn(),
  generateSatireLocally: vi.fn(),
  generateTextLocally: vi.fn().mockResolvedValue({ text: '{"tags":["tag-a","tag-b"]}' }),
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
import { trackCost } from '../../services/aiCostService';
import { analyzeTheoryLocally, generateSatireLocally } from '../../services/localFallbackService';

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
    vi.mocked(dbService.getAnalysis).mockResolvedValue(null);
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
      });

      const result = await analyzeTheoryRouted(
        mockTheory,
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result.fullDescription).toBe('XAI analysis');
    });
  });

  describe('generateSatireRouted', () => {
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
      });

      const result = await generateSatireRouted(
        'en',
        { topic: 'Tea' },
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'ollama' })
      );

      expect(callProvider).toHaveBeenCalled();
      expect(result.title).toBe('Ollama Satire');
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

      expect(enhanceTheoryContent).toHaveBeenCalledWith('Title', 'Draft', 'EXPAND', 'en');
      expect(result).toBe('Expanded dossier');
    });

    it('routes EXPAND through callProvider for xai', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'XAI expanded narrative',
        model: 'grok-2',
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

    it('uses local fallback for local provider', async () => {
      const { generateSatireLocally } = await import('../../services/localFallbackService');
      vi.mocked(generateSatireLocally).mockResolvedValue({
        title: 'Local Satire',
        content: 'Offline body',
      });

      const result = await generateSatireRouted(
        'de',
        { topic: 'Cats' },
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'local' })
      );

      expect(generateSatireLocally).toHaveBeenCalled();
      expect(result.title).toBe('Local Satire');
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
      vi.mocked(dbService.getAnalysis).mockResolvedValue({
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

    it('uses local provider path for analyzeTheoryRouted', async () => {
      const { analyzeTheoryLocally } = await import('../../services/localFallbackService');
      vi.mocked(analyzeTheoryLocally).mockResolvedValue({
        fullDescription: 'Local analysis',
        originStory: 'Local origin',
        debunking: 'Local debunk',
        scientificConsensus: 'Local consensus',
        sources: ['Local source'],
      });

      const result = await analyzeTheoryRouted(
        mockTheory,
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'local' })
      );

      expect(analyzeTheoryLocally).toHaveBeenCalled();
      expect(result.fullDescription).toBe('Local analysis');
      expect(result.sources[0]?.sourceType).toBe('LOCAL');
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

    it('falls back to local when xai provider fails', async () => {
      const { analyzeTheoryLocally } = await import('../../services/localFallbackService');
      vi.mocked(callProvider).mockRejectedValue(new Error('Network down'));
      vi.mocked(analyzeTheoryLocally).mockResolvedValue({
        fullDescription: 'Fallback analysis',
        originStory: 'F',
        debunking: 'D',
        scientificConsensus: 'S',
        sources: [],
      });

      const result = await analyzeTheoryRouted(
        mockTheory,
        'en',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(result.fullDescription).toBe('Fallback analysis');
    });

    it('handles invalid JSON from provider with graceful parse fallback', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'not valid json at all',
        model: 'grok-2',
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

    it('uses local provider for EXPAND mode', async () => {
      const { generateTextLocally } = await import('../../services/localFallbackService');
      vi.mocked(generateTextLocally).mockResolvedValue({ text: 'Locally expanded' });

      const result = await enhanceTheoryContentRouted(
        'Title',
        'Draft',
        'EXPAND',
        'de',
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'local' })
      );

      expect(generateTextLocally).toHaveBeenCalled();
      expect(result).toBe('Locally expanded');
    });

    it('returns empty tags when ollama returns invalid TAGS JSON', async () => {
      vi.mocked(callProvider).mockResolvedValue({
        text: 'broken',
        model: 'llama3',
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
    it('falls back to local satire when callProvider fails', async () => {
      const { generateSatireLocally } = await import('../../services/localFallbackService');
      vi.mocked(callProvider).mockRejectedValue(new Error('Provider offline'));
      vi.mocked(generateSatireLocally).mockResolvedValue({
        title: 'Fallback Satire',
        content: 'Offline content',
      });

      const result = await generateSatireRouted(
        'en',
        { topic: 'Pizza' },
        aiConfigFromSettings({ ...baseSettings, aiProvider: 'xai' })
      );

      expect(result.title).toBe('Fallback Satire');
    });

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

describe('causes that the user can act on', () => {
  const theory = { id: 't1', title: 'T', shortDescription: 'D' } as never;
  const config = { provider: 'anthropic', forceRefresh: true } as const;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['PROVIDER_MODEL_NOT_FOUND: x', 'PROVIDER_REFUSED', 'PROVIDER_TRUNCATED', 'MISSING_ANTHROPIC_API_KEY', 'RATE_LIMIT_EXCEEDED'])(
    '%s is reported and not replaced by a local result',
    async (message) => {
      vi.mocked(callProvider).mockRejectedValue(new Error(message));
      await expect(analyzeTheoryRouted(theory, 'en', config)).rejects.toThrow(message);
      await expect(generateSatireRouted('en', {}, config)).rejects.toThrow(message);
      expect(analyzeTheoryLocally).not.toHaveBeenCalled();
      expect(generateSatireLocally).not.toHaveBeenCalled();
    },
  );

  it('counts the cost of a call once: callProvider does it', async () => {
    vi.mocked(callProvider).mockResolvedValue({ text: '{"title":"T","content":"C"}', provider: 'anthropic', model: 'm' });
    await analyzeTheoryRouted(theory, 'en', config);
    await generateSatireRouted('en', {}, config);
    expect(trackCost).not.toHaveBeenCalled();
  });
});

