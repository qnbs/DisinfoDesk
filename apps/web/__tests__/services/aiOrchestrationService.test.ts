import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  aiConfigFromSettings,
  analyzeTheoryRouted,
  generateSatireRouted,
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
  generateTextLocally: vi.fn(),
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

import { analyzeTheoryWithGemini, generateSatireTheory } from '../../services/geminiService';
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
  });
});
