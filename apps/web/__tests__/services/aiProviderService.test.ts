import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { callProvider, listAvailableModels, testProviderConnection } from '../../services/aiProviderService';
import { checkRateLimit } from '../../services/aiCostService';
import { generateChromeBuiltInText, testChromeBuiltInConnection } from '../../services/chromeBuiltInService';

vi.mock('../../services/secureApiKeyService', () => ({
  secureApiKeyService: {
    getProviderKey: vi.fn(),
    testApiKey: vi.fn().mockResolvedValue({ ok: true }),
  },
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
      // The answer names the model that was really called.
      expect(result.model).toBe('grok-4.3');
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

    it('counts a request once: here, or in the Chrome service for Chrome', async () => {
      vi.mocked(checkRateLimit).mockClear();
      await callProvider('chrome', [{ role: 'user', content: 'hello' }]);
      expect(checkRateLimit).not.toHaveBeenCalled();
    });

    it('routes chrome provider through generateChromeBuiltInText', async () => {
      const { generateChromeBuiltInText } = await import('../../services/chromeBuiltInService');
      vi.mocked(generateChromeBuiltInText).mockResolvedValue('chrome response');

      const result = await callProvider('chrome', [{ role: 'user', content: 'hello' }]);
      expect(generateChromeBuiltInText).toHaveBeenCalled();
      expect(result.provider).toBe('chrome');
      expect(result.text).toBe('chrome response');
    });

    it('throws when anthropic key is missing', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue(null);
      await expect(
        callProvider('anthropic', [{ role: 'user', content: 'test' }])
      ).rejects.toThrow(/MISSING_ANTHROPIC_API_KEY/);
    });

    it('calls anthropic messages API with system prompt', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('sk-ant-test');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({ content: [{ type: 'text', text: 'claude says hi' }] }),
          { status: 200 }
        )
      );

      const result = await callProvider(
        'anthropic',
        [
          { role: 'system', content: 'You are helpful' },
          { role: 'user', content: 'hello' },
        ],
        { model: 'claude-sonnet-4-20250514', temperature: 0.5 }
      );
      const body = JSON.parse(String(vi.mocked(globalThis.fetch).mock.calls[0][1]?.body));
      expect(body).toMatchObject({ model: 'claude-sonnet-5-6', system: 'You are helpful' });
      expect(body).not.toHaveProperty('temperature');

      expect(result.provider).toBe('anthropic');
      expect(result.text).toBe('claude says hi');
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://api.anthropic.com/v1/messages',
        expect.objectContaining({ method: 'POST' })
      );
    });

    it('throws on provider API error response', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('xai-test-key');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('rate limited', { status: 429 })
      );

      await expect(
        callProvider('xai', [{ role: 'user', content: 'hello' }])
      ).rejects.toThrow(/Provider API error 429/);
    });

    it.each([
      ['xai', 429, '', 'PROVIDER_QUOTA'],
      ['anthropic', 400, 'Your credit balance is too low', 'PROVIDER_QUOTA'],
      ['anthropic', 401, '', 'PROVIDER_KEY_REJECTED'],
      ['xai', 400, 'Incorrect API key provided: xa***12', 'PROVIDER_KEY_REJECTED'],
      ['xai', 400, 'Bad request', /^Provider API error 400/],
      ['ollama', 403, '', /^Provider API error 403/],
    ] as const)('%s: status %i %s is reported as it should be', async (provider, status, text, cause) => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('test-key');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(text, { status }));
      await expect(callProvider(provider, [{ role: 'user', content: 'hello' }])).rejects.toThrow(cause);
    });

    it.each(['xai', 'anthropic', 'ollama'] as const)('%s: names a model that does not exist as the cause', async (provider) => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('test-key');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('no such model', { status: 404 }));
      await expect(callProvider(provider, [{ role: 'user', content: 'x' }])).rejects.toThrow('PROVIDER_MODEL_NOT_FOUND');
    });

    it('does not pass off a refusal as an answer', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('test-key');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ stop_reason: 'refusal', content: [] }));
      await expect(callProvider('anthropic', [{ role: 'user', content: 'x' }])).rejects.toThrow('PROVIDER_REFUSED');
    });

    it('requests json response format when configured', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('xai-test-key');
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }),
          { status: 200 }
        )
      );

      await callProvider('xai', [{ role: 'user', content: 'json please' }], {
        responseFormat: 'json',
      });

      const body = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
      expect(body.response_format).toEqual({ type: 'json_object' });
    });

    it('rejects immediately without calling fetch when caller signal is already aborted', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const controller = new AbortController();
      controller.abort();

      await expect(
        callProvider('ollama', [{ role: 'user', content: 'abort me' }], { signal: controller.signal }),
      ).rejects.toMatchObject({ name: 'AbortError' });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('propagates caller AbortSignal into fetch so in-flight HTTP calls abort on cancel', async () => {
      const controller = new AbortController();
      let observedSignal: AbortSignal | null | undefined;
      vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
        observedSignal = init?.signal;
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        });
      });

      const pending = callProvider('ollama', [{ role: 'user', content: 'cancel mid-flight' }], {
        signal: controller.signal,
      });
      await Promise.resolve();
      expect(observedSignal?.aborted).toBe(false);
      controller.abort();
      await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
      expect(observedSignal?.aborted).toBe(true);
    });

    it('forwards caller AbortSignal to Chrome built-in AI and rejects already-aborted Chrome calls', async () => {
      const aborted = new AbortController();
      aborted.abort();
      await expect(
        callProvider('chrome', [{ role: 'user', content: 'cancel chrome' }], { signal: aborted.signal }),
      ).rejects.toMatchObject({ name: 'AbortError' });

      const active = new AbortController();
      vi.mocked(generateChromeBuiltInText).mockResolvedValueOnce('on-device reply');
      const res = await callProvider('chrome', [{ role: 'user', content: 'hello nano' }], { signal: active.signal });
      expect(res.text).toBe('on-device reply');
      const signal = vi.mocked(generateChromeBuiltInText).mock.lastCall?.[3];
      expect(signal?.aborted).toBe(false);
      active.abort();
      expect(signal?.aborted).toBe(true);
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

    it('validates gemini key via secureApiKeyService', async () => {
      const result = await testProviderConnection('gemini', 'AIza-test-key');
      expect(result.ok).toBe(true);
    });

    it.each([
      ['anthropic', 'https://api.anthropic.com/v1/models?limit=1000', 'x-api-key'],
      ['xai', 'https://api.x.ai/v1/models', 'Authorization'],
    ] as const)('%s: lists the models, without naming one and without costs', async (provider, url, header) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ data: [{ id: 'a' }, { id: 'b' }] }));
      await expect(testProviderConnection(provider, 'test-key')).resolves.toEqual({ ok: true, models: [{ id: 'a' }, { id: 'b' }] });
      const [calledUrl, init] = fetchSpy.mock.calls[0];
      expect(calledUrl).toBe(url);
      expect(init).toMatchObject({ method: 'GET' });
      expect(init?.headers).toHaveProperty(header);
      expect(String(calledUrl)).not.toContain('test-key');
    });

    it('returns INVALID_KEY for anthropic 401', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 401 }));
      const result = await testProviderConnection('anthropic', 'sk-ant-bad');
      expect(result.ok).toBe(false);
      expect(result.error).toBe('INVALID_KEY');
    });

    it('delegates chrome connection test', async () => {
      vi.mocked(testChromeBuiltInConnection).mockResolvedValue({ ok: true });
      const result = await testProviderConnection('chrome');
      expect(result.ok).toBe(true);
    });

    it('does not list models without a key, or for on-device providers', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue(null);
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      for (const provider of ['anthropic', 'xai', 'chrome'] as const) {
        await expect(listAvailableModels(provider)).resolves.toBeNull();
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('lists the models of the stored key', async () => {
      vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue('test-key');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ data: [{ id: 'grok-4.3' }] }));
      await expect(listAvailableModels('xai')).resolves.toEqual([{ id: 'grok-4.3' }]);
    });

    it.each([Response.json({}), new Response('', { status: 500 })])('treats an unusable list as unknown', async (response) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
      await expect(listAvailableModels('ollama')).resolves.toBeNull();
    });

    it('returns NETWORK_ERROR when fetch throws', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
      const result = await testProviderConnection('ollama', undefined, 'http://localhost:11434');
      expect(result.ok).toBe(false);
      expect(result.error).toBe('NETWORK_ERROR');
    });

    it('preserves caller cancellation and timeout when AbortSignal.any is unavailable', async () => {
      const originalAny = AbortSignal.any;
      Object.defineProperty(AbortSignal, 'any', { value: undefined, configurable: true });
      try {
        const controller = new AbortController();
        let capturedSignal: AbortSignal | undefined;
        vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
          capturedSignal = init?.signal ?? undefined;
          return new Promise<Response>((_resolve, reject) => {
            capturedSignal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
            controller.abort();
          });
        });
        await expect(
          callProvider(
            'ollama',
            [{ role: 'user', content: 'hi' }],
            { model: 'llama3.2', ollamaEndpoint: 'http://localhost:11434', signal: controller.signal },
          ),
        ).rejects.toThrow();
        expect(capturedSignal?.aborted).toBe(true);
      } finally {
        Object.defineProperty(AbortSignal, 'any', { value: originalAny, configurable: true });
      }
    });
  });
});
