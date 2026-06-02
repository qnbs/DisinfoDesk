import { describe, it, expect } from 'vitest';
import {
  validateTheoryAnalysis,
  validateMediaAnalysis,
  validateSatireResponse,
  validateChatResponse,
  validateEnhanceTags,
  validateEnhanceText,
  validateTheoryV2,
  validateProviderResponse,
  validateAIJson,
  TheoryAnalysisSchema,
} from '../../services/aiValidationSchemas';

describe('aiValidationSchemas', () => {
  describe('validateTheoryAnalysis', () => {
    it('sanitizes valid analysis fields', () => {
      const result = validateTheoryAnalysis({
        fullDescription: 'Description',
        originStory: 'Origin',
        debunking: 'Debunk',
        scientificConsensus: 'Consensus',
        sources: [{ title: 'Source A', url: 'https://example.com' }],
      });
      expect(result.fullDescription).toBe('Description');
      expect(result.sources).toHaveLength(1);
    });

    it('returns safe defaults on invalid data', () => {
      const result = validateTheoryAnalysis({ fullDescription: 123 });
      expect(result.fullDescription).toContain('format error');
      expect(result.sources).toEqual([]);
    });
  });

  describe('validateMediaAnalysis', () => {
    it('validates media analysis shape', () => {
      const result = validateMediaAnalysis({
        plotSummary: 'Plot',
        hiddenSymbolism: 'Symbols',
        predictiveProgramming: 'Predictive',
        realWorldParallels: 'Parallels',
      });
      expect(result.plotSummary).toBe('Plot');
    });

    it('returns defaults on failure', () => {
      const result = validateMediaAnalysis(null);
      expect(result.plotSummary).toContain('format error');
    });
  });

  describe('validateSatireResponse', () => {
    it('validates title and content', () => {
      const result = validateSatireResponse({ title: 'Title', content: 'Body' });
      expect(result.title).toBe('Title');
      expect(result.content).toBe('Body');
    });

    it('returns error payload on invalid data', () => {
      const result = validateSatireResponse({ title: '', content: '' });
      expect(result.title).toBe('Generation Error');
    });
  });

  describe('validateChatResponse', () => {
    it('returns sanitized text for valid input', () => {
      expect(validateChatResponse('Hello world')).toBe('Hello world');
    });

    it('returns fallback for empty input', () => {
      expect(validateChatResponse('   ')).toBe('No response received.');
    });
  });

  describe('validateEnhanceTags', () => {
    it('parses tag arrays', () => {
      expect(validateEnhanceTags({ tags: ['a', 'b'] })).toEqual(['a', 'b']);
    });

    it('returns empty array on invalid input', () => {
      expect(validateEnhanceTags({ tags: 'not-array' })).toEqual([]);
    });
  });

  describe('validateEnhanceText', () => {
    it('sanitizes string text', () => {
      expect(validateEnhanceText('Expanded narrative')).toBe('Expanded narrative');
    });

    it('returns empty for non-string', () => {
      expect(validateEnhanceText(42)).toBe('');
    });
  });

  describe('validateTheoryV2', () => {
    it('accepts minimal valid theory', () => {
      const theory = validateTheoryV2({
        id: 't-1',
        title: 'Title',
        shortDescription: 'Desc',
        category: 'Cat',
        dangerLevel: 'Low',
        popularity: 50,
      });
      expect(theory?.id).toBe('t-1');
    });

    it('returns null for invalid theory', () => {
      expect(validateTheoryV2({ id: '' })).toBeNull();
    });
  });

  describe('validateProviderResponse', () => {
    it('validates provider response envelope', () => {
      const result = validateProviderResponse({
        text: 'Answer',
        provider: 'xai',
        model: 'grok-2',
      });
      expect(result?.text).toBe('Answer');
      expect(result?.provider).toBe('xai');
    });

    it('returns null for invalid provider', () => {
      expect(validateProviderResponse({ text: 'x', provider: 'unknown', model: 'm' })).toBeNull();
    });
  });

  describe('validateAIJson', () => {
    it('parses JSON against schema with clean function', () => {
      const result = validateAIJson(
        '```json\n{"fullDescription":"Desc","originStory":"O","debunking":"D","scientificConsensus":"S"}\n```',
        TheoryAnalysisSchema,
        (t) => t.replace(/```json/gi, '').replace(/```/g, '').trim()
      );
      expect(result?.fullDescription).toBe('Desc');
    });

    it('returns null for malformed JSON', () => {
      expect(validateAIJson('not json', TheoryAnalysisSchema)).toBeNull();
    });
  });
});
