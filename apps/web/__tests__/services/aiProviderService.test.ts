import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { callProvider, testProviderConnection } from '../../services/aiProviderService';

vi.mock('../../services/secureApiKeyService', () => ({
  secureApiKeyService: {
    getProviderKey: vi.fn(),
    testApiKey: vi.fn().mockResolvedValue({ ok: true }),
  },
}));

vi.mock('../../services/localFallbackService', () => ({
  generateTextLocally: vi.fn().mockResolvedValue({ text: 'local answer', model: 'local-fallback' }),
  getLocalFallbackStatus: vi.fn().mockReturnValue({ available: true, modelsLoaded: [], loading: false }),
}));

vi.mock('../../services/chromeBuiltInService', () => ({
  generateChromeBuiltInText: vi.fn().mockResolvedValue('chrome answer'),
  testChromeBuiltInConnection: vi.fn().mockResolvedValue({ ok: true }),
}));

vi.mock('../../services/aiCostService', () => ({
  checkRateLimit: vi.fn(),
  trackCost: vi.fn(),
}));

import { secureApiKeyService } from '../../services/secureApiKeyService';
import { generateTextLocally } from '../../services/localFallbackService';

describe('aiProviderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('callProvider', () => {
    it('rejects gemini with native SDK message', async () => {
      await expect(
        callProvider('gemini', [{ role: 'user', content: 'hi' }])
      ).rejects.toThrow(/GEMINI_USE_NATIVE_SDK/);
    });

    it('routes local provider through generateTextLocally', async () => {
      const result = await callProvider('local', [{ role: 'user', content: 'hello' }]);
      expect(generateTextLocally).toHaveBeenCalled();
      expect(result.provider).toBe('local');
      expect(result.text).toContain('local answer');
    });

    it('throws when xai key is missing', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue(null);
      await expect(
        callProvider('xai', [{ role: 'user', content: 'test' }])
      ).rejects.toThrow(/MISSING_XAI_API_KEY/);
    });

    it('calls xai OpenAI-compatible endpoint', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('xai-test-key');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({ choices: [{ message: { content: 'grok says hi' } }] }),
          { status: 200 }
        )
      );

      const result = await callProvider('xai', [{ role: 'user', content: 'hello' }], {
        model: 'grok-3-mini',
      });

      expect(result.provider).toBe('xai');
      expect(result.text).toBe('grok says hi');
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://api.x.ai/v1/chat/completions',
        expect.objectContaining({ method: 'POST' })
      );
    });

    it('calls ollama at configured endpoint without API key', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({ choices: [{ message: { content: 'ollama reply' } }] }),
          { status: 200 }
        )
      );

      const result = await callProvider(
        'ollama',
        [{ role: 'user', content: 'ping' }],
        { ollamaEndpoint: 'http://127.0.0.1:11434', model: 'llama3.2' }
      );

      expect(result.text).toBe('ollama reply');
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:11434/v1/chat/completions',
        expect.any(Object)
      );
    });
  });

  describe('testProviderConnection', () => {
    it('returns NO_KEY for gemini without key', async () => {
      const result = await testProviderConnection('gemini');
      expect(result.ok).toBe(false);
      expect(result.error).toBe('NO_KEY');
    });

    it('probes ollama tags endpoint', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
      const result = await testProviderConnection('ollama', undefined, 'http://localhost:11434');
      expect(result.ok).toBe(true);
    });

    it('returns INVALID_KEY for xai 401', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 401 }));
      const result = await testProviderConnection('xai', 'xai-bad-key');
      expect(result.ok).toBe(false);
      expect(result.error).toBe('INVALID_KEY');
    });

    it('checks local fallback availability', async () => {
      const result = await testProviderConnection('local');
      expect(result.ok).toBe(true);
    });
  });
});
