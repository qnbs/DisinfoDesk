import { describe, it, expect, vi } from 'vitest';
import { cleanJsonOutput, flattenToString, sanitizeTheoryFields } from '../../utils/aiJsonParsing';

vi.mock('../../services/aiGuardService', () => ({
  sanitizeAIOutput: (value: string) => value.replace(/<script>/gi, ''),
}));

describe('aiJsonParsing', () => {
  describe('cleanJsonOutput', () => {
    it('returns empty object for blank input', () => {
      expect(cleanJsonOutput('')).toBe('{}');
    });

    it('strips markdown fences and extracts JSON object', () => {
      const raw = 'Here is data:\n```json\n{"title":"Test","score":42}\n```';
      expect(cleanJsonOutput(raw)).toBe('{"title":"Test","score":42}');
    });

    it('removes control characters from payload', () => {
      expect(cleanJsonOutput('{"a":1}\x00')).toBe('{"a":1}');
    });
  });

  describe('flattenToString', () => {
    it('handles primitives and nullish values', () => {
      expect(flattenToString(null)).toBe('');
      expect(flattenToString(42)).toBe('42');
      expect(flattenToString(true)).toBe('true');
      expect(flattenToString('text')).toBe('text');
    });

    it('joins arrays and formats nested objects', () => {
      expect(flattenToString(['a', 'b'])).toBe('a\n\nb');
      const objectText = flattenToString({ summary: 'Line', nested: { key: 'val' } });
      expect(objectText).toContain('**Summary**: Line');
      expect(objectText).toContain('**Nested**:');
    });
  });

  describe('sanitizeTheoryFields', () => {
    it('sanitizes string fields via aiGuardService', () => {
      const result = sanitizeTheoryFields({
        title: 'Safe<script>',
        score: 10,
      });
      expect(result.title).toBe('Safe');
      expect(result.score).toBe(10);
    });
  });
});
