import { describe, it, expect } from 'vitest';
import {
  SATIRE_MARK,
  markSatire,
  validateMediaAnalysis,
  validateSatireResponse,
  validateChatResponse,
  validateEnhanceTags,
  validateEnhanceText,
  validateTheoryV2,
  validateProviderResponse,
} from '../../services/aiValidationSchemas';

describe('aiValidationSchemas', () => {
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
      expect(result.content).toBe(`${SATIRE_MARK}\n\nBody\n\n${SATIRE_MARK}`);
      // Marking twice changes nothing.
      expect(markSatire(result.content)).toBe(result.content);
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
});
