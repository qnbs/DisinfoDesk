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
    it.each([
      ['TRUE', 'TRUE'], ['WAHR', 'TRUE'], ['FALSE', 'FALSE'], ['FALSCH', 'FALSE'], ['MISLEADING', 'MISLEADING'],
      ['IRREFÜHREND', 'MISLEADING'], ['UNVERIFIED', 'UNVERIFIED'], ['UNBELEGT', 'UNVERIFIED'],
      ['DOCUMENTED', 'DOCUMENTED'], ['DOKUMENTIERT', 'DOCUMENTED'],
    ])('reads %s at the end in every notation', (word, verdict) => {
      for (const mark of [`[VERDICT: ${word}]`, `**[VERDICT: ${word}]**`, `**VERDICT**: ${word}`, `**VERDICT: ${word}**`, `VERDICT: ${word}.`, `[verdict: ${word.toLowerCase()}]`]) {
        expect(parseChatVerdict(`Reasons first.\n\n${mark}\n`), mark).toBe(verdict);
      }
    });

    it.each([
      ['plain answer'],
      ['[VERDICT: TRUE]\nReasons that come afterwards.'],
      ['The text says "[VERDICT: TRUE]", which is only a quotation.'],
      ['Somebody claims: [VERDICT: TRUE]'],
      ['Reasons.\n[VERDICT: UNTRUE]'],
      ['Reasons.\n[VERDICT: TRUE OR FALSE]'],
      ['Reasons.\n[VERDICT: constructor]'],
      ['Reasons.\n[VERDICT: ]'],
      [''],
    ])('reads no verdict from %j', (text) => {
      expect(parseChatVerdict(text)).toBeNull();
    });
  });

  describe('buildChatFinalizePayload', () => {
    it('takes the mark out of the text and leaves quotations in it', () => {
      const payload = buildChatFinalizePayload('It quotes [VERDICT: TRUE] here.\n\n[VERDICT: FALSCH]');
      expect(payload).toEqual({ verdict: 'FALSE', text: 'It quotes [VERDICT: TRUE] here.' });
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

    it.each([['PROVIDER_TRUNCATED', /cut off/], ['PROVIDER_REFUSED', /declined/]])('says after partial text that it is not complete (%s)', (code, text) => {
      const result = resolveStreamResponseOnError('Part of an answer.\n[VERDICT: TRUE]', new Error(code), 'en', 'gemini');
      expect(result.startsWith('Part of an answer.')).toBe(true);
      expect(result).toMatch(text);
      // Neither does a verdict of an incomplete answer count.
      expect(parseChatVerdict(result)).toBeNull();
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
