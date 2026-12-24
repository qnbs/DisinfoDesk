import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getChatErrorMessage,
  resetChatSessionsForProvider,
  streamRoutedChat,
} from '../../services/chatRoutingService';

vi.mock('../../services/geminiService', () => ({
  streamChatWithSkeptic: vi.fn(async function* () {
    yield 'gemini-chunk';
  }),
  resetChatSession: vi.fn(),
}));

vi.mock('../../services/chromeBuiltInService', () => ({
  streamChromeBuiltInChat: vi.fn(async function* () {
    yield 'chrome-chunk';
  }),
  resetChromeSession: vi.fn(),
}));


vi.mock('../../services/aiProviderService', () => ({
  callProvider: vi.fn().mockResolvedValue({ text: 'provider answer', provider: 'xai', model: 'grok-real' }),
  streamOpenRouter: vi.fn(async function* () {
    yield* ['One.', '\n\n', 'a < b'];
  }),
}));

import { resetChatSession, streamChatWithSkeptic } from '../../services/geminiService';
import { resetChromeSession } from '../../services/chromeBuiltInService';
import { callProvider } from '../../services/aiProviderService';

describe('chatRoutingService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getChatErrorMessage', () => {
    it('maps missing gemini key to localized message', () => {
      const msg = getChatErrorMessage(
        new Error('MISSING_GEMINI_API_KEY'),
        'de',
        'gemini'
      );
      expect(msg).toContain('Gemini');
    });

    it('maps missing xai/anthropic keys', () => {
      const msg = getChatErrorMessage(new Error('MISSING_XAI'), 'en', 'xai');
      expect(msg.length).toBeGreaterThan(0);
    });

    it('maps chrome unsupported errors', () => {
      const msg = getChatErrorMessage(
        new Error('CHROME_AI_UNSUPPORTED'),
        'en',
        'chrome'
      );
      expect(msg.toLowerCase()).toContain('chrome');
    });

    it('maps ollama network errors', () => {
      const msg = getChatErrorMessage(
        new Error('fetch failed'),
        'de',
        'ollama'
      );
      expect(msg.toLowerCase()).toMatch(/ollama|verbindung|connection/i);
    });

    it('returns generic connection message for unknown errors', () => {
      const msg = getChatErrorMessage(new Error('unknown'), 'de', 'gemini');
      expect(msg.length).toBeGreaterThan(0);
    });
  });

  describe('resetChatSessionsForProvider', () => {
    it('resets gemini session', () => {
      resetChatSessionsForProvider('gemini');
      expect(resetChatSession).toHaveBeenCalled();
    });

    it('resets chrome session', () => {
      resetChatSessionsForProvider('chrome');
      expect(resetChromeSession).toHaveBeenCalled();
    });

    it('no-op for other providers', () => {
      resetChatSessionsForProvider('ollama');
      expect(resetChatSession).not.toHaveBeenCalled();
      expect(resetChromeSession).not.toHaveBeenCalled();
    });
  });

  describe('streamRoutedChat', () => {
    async function collect(gen: AsyncGenerator<string>): Promise<string> {
      let out = '';
      for await (const chunk of gen) out += chunk;
      return out;
    }

    it('passes on the parts of an OpenRouter answer unchanged, also a mere line break', async () => {
      const parts: string[] = [];
      for await (const part of streamRoutedChat([], 'question', 'en', { provider: 'openrouter', model: 'z-ai/glm-5.3:free' })) parts.push(part);
      expect(parts).toEqual(['One.', '\n\n', 'a < b']);
      expect(callProvider).not.toHaveBeenCalled();
    });

    it('names no model when the provider sent no text', async () => {
      const onMadeBy = vi.fn();
      vi.mocked(callProvider).mockResolvedValueOnce({ text: ' ', provider: 'xai', model: 'grok-real' });
      const result = await collect(streamRoutedChat([], 'question', 'de', { provider: 'xai', model: 'grok', onMadeBy }));
      expect(result).toContain('No response received.');
      expect(onMadeBy).not.toHaveBeenCalled();
    });

    it('routes xai through callProvider with chunked output, names the model and forwards AbortSignal', async () => {
      const onMadeBy = vi.fn();
      const controller = new AbortController();
      const result = await collect(
        streamRoutedChat([], 'question', 'de', { provider: 'xai', model: 'grok', onMadeBy }, undefined, controller.signal)
      );
      expect(onMadeBy).toHaveBeenCalledExactlyOnceWith({ provider: 'xai', model: 'grok-real' });
      expect(callProvider).toHaveBeenCalledWith(
        'xai',
        expect.any(Array),
        expect.objectContaining({ model: 'grok', task: 'debunkChat', signal: expect.any(AbortSignal) })
      );
      controller.abort();
      expect(vi.mocked(callProvider).mock.lastCall?.[2]?.signal?.aborted).toBe(true);
      expect(result).toContain('provider answer');
    });

    it('forwards AbortSignal to Gemini streamChatWithSkeptic', async () => {
      const controller = new AbortController();
      const result = await collect(
        streamRoutedChat([], 'question', 'en', { provider: 'gemini', model: 'gemini-2.5-flash' }, 'ctx', controller.signal)
      );
      expect(streamChatWithSkeptic).toHaveBeenCalledWith(
        [],
        'question',
        'en',
        expect.objectContaining({ model: 'gemini-2.5-flash' }),
        'ctx',
        expect.any(AbortSignal)
      );
      controller.abort();
      expect(vi.mocked(streamChatWithSkeptic).mock.lastCall?.[5]?.aborted).toBe(true);
      expect(result).toContain('gemini-chunk');
    });
  });
});
