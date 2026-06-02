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

vi.mock('../../services/localFallbackService', () => ({
  chatLocally: vi.fn().mockResolvedValue({ text: 'local answer' }),
}));

vi.mock('../../services/aiProviderService', () => ({
  callProvider: vi.fn().mockResolvedValue({ text: 'provider answer' }),
}));

import { resetChatSession } from '../../services/geminiService';
import { resetChromeSession } from '../../services/chromeBuiltInService';
import { chatLocally } from '../../services/localFallbackService';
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

    it('routes local provider through chatLocally', async () => {
      const result = await collect(
        streamRoutedChat([], 'hello', 'en', { provider: 'local' })
      );
      expect(chatLocally).toHaveBeenCalled();
      expect(result).toContain('local answer');
    });

    it('routes xai through callProvider with chunked output', async () => {
      const result = await collect(
        streamRoutedChat([], 'question', 'de', { provider: 'xai', model: 'grok' })
      );
      expect(callProvider).toHaveBeenCalledWith(
        'xai',
        expect.any(Array),
        expect.objectContaining({ model: 'grok' })
      );
      expect(result).toContain('provider answer');
    });
  });
});
