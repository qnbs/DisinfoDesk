import { describe, it, expect, vi } from 'vitest';
import {
  buildChatFinalizePayload,
  parseChatVerdict,
  resolveStreamResponseOnError,
} from '../../utils/chatFinalize';

vi.mock('../../services/chatRoutingService', () => ({
  getChatErrorMessage: vi.fn(
    (_err: unknown, lang: string) =>
      lang === 'de' ? 'Ollama nicht erreichbar.' : 'Ollama unreachable.'
  ),
}));

describe('chatFinalize', () => {
  describe('parseChatVerdict', () => {
    it('parses German verdict markers', () => {
      expect(parseChatVerdict('Analysis **VERDICT**: FALSCH end')).toBe('FALSE');
    });

    it('parses English verdict markers', () => {
      expect(parseChatVerdict('**VERDICT**: TRUE')).toBe('TRUE');
    });

    it('returns null when no verdict present', () => {
      expect(parseChatVerdict('plain answer')).toBeNull();
    });

    it('parses MISLEADING verdict', () => {
      expect(parseChatVerdict('**VERDICT**: IRREFÜHREND')).toBe('MISLEADING');
      expect(parseChatVerdict('VERDICT: MISLEADING')).toBe('MISLEADING');
    });

    it('parses UNVERIFIED verdict', () => {
      expect(parseChatVerdict('**VERDICT**: UNBELEGT')).toBe('UNVERIFIED');
    });
  });

  describe('buildChatFinalizePayload', () => {
    it('strips verdict from visible text', () => {
      const payload = buildChatFinalizePayload(
        'The claim is false. **VERDICT**: FALSCH'
      );
      expect(payload.verdict).toBe('FALSE');
      expect(payload.text).not.toMatch(/verdict/i);
      expect(payload.text.length).toBeGreaterThan(0);
    });

    it('preserves error text when stream failed before chunks', () => {
      const errorText = 'Ollama nicht erreichbar.';
      const payload = buildChatFinalizePayload(errorText);
      expect(payload.text).toBe(errorText);
      expect(payload.verdict).toBeNull();
    });
  });

  describe('resolveStreamResponseOnError', () => {
    it('keeps accumulated stream text when present', () => {
      const result = resolveStreamResponseOnError(
        'partial ',
        new Error('NETWORK'),
        'en',
        'ollama'
      );
      expect(result).toBe('partial ');
    });

    it('returns localized error when accumulated is empty', () => {
      const result = resolveStreamResponseOnError(
        '',
        new Error('MISSING_OLLAMA'),
        'de',
        'ollama'
      );
      expect(result).toBe('Ollama nicht erreichbar.');
    });
  });
});
