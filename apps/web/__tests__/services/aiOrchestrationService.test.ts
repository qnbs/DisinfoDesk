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
  beforeEach(() => {
    vi.clearAllMocks();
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
  });
});
