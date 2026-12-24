import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultModel } from '@/config/aiModels';
import { callProvider, loadOpenRouterCatalog, streamOpenRouter, testProviderConnection } from '@/services/aiProviderService';
import { getCostSummary } from '@/services/aiCostService';
import { endPause } from '@/services/openRouter/limits';
import { secureApiKeyService } from '@/services/secureApiKeyService';

// Not a real key.
const KEY = `sk-or-v1-${'0'.repeat(64)}`;
const MODEL = getDefaultModel('openrouter');
const QUESTION = [{ role: 'user' as const, content: 'Is this true?' }];
const network = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const answer = (content: string) => json({ model: 'z-ai/glm-5.3', choices: [{ finish_reason: 'stop', message: { content } }] });
const sent = (call = 0) => {
  const [url, init] = network.mock.calls[call];
  return { url: String(url), init, headers: new Headers(init?.headers), body: JSON.parse(String(init?.body ?? '{}')) };
};

beforeEach(() => {
  endPause();
  sessionStorage.clear();
  vi.stubGlobal('fetch', network);
  vi.spyOn(secureApiKeyService, 'getProviderKey').mockImplementation(async (provider) => (provider === 'openrouter' ? KEY : null));
});
afterEach(() => {
  network.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('OpenRouter as a provider', () => {
  it('sends one request with the strict policy and names the model that answered', async () => {
    network.mockResolvedValue(answer('No.'));
    await expect(callProvider('openrouter', QUESTION, { responseFormat: 'json' })).resolves.toEqual({
      text: 'No.', provider: 'openrouter', model: 'z-ai/glm-5.3',
    });
    expect(network).toHaveBeenCalledOnce();
    const { url, init, headers, body } = sent();
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(init).toMatchObject({ method: 'POST', redirect: 'error' });
    expect(headers.get('Authorization')).toBe(`Bearer ${KEY}`);
    expect(body).toMatchObject({
      model: MODEL,
      provider: { allow_fallbacks: false, data_collection: 'deny', require_parameters: true },
      response_format: { type: 'json_object' },
    });
    expect(body).not.toHaveProperty('models');
  });

  it('passes the prompt guard like every other provider', async () => {
    network.mockResolvedValue(answer('No.'));
    await callProvider('openrouter', [{ role: 'user', content: 'x'.repeat(9000) }]);
    expect(sent().body.messages[0].content.length).toBeLessThanOrEqual(8000);
  });

  it('sends nothing without a key', async () => {
    vi.mocked(secureApiKeyService.getProviderKey).mockResolvedValue(null);
    await expect(callProvider('openrouter', QUESTION)).rejects.toThrow('MISSING_OPENROUTER_API_KEY');
    expect(network).not.toHaveBeenCalled();
  });

  it('asks no other model or provider after an error', async () => {
    network.mockResolvedValue(json({ error: { code: 503, message: 'No available model provider meets your routing requirements' } }, 503));
    await expect(callProvider('openrouter', QUESTION)).rejects.toThrow('PROVIDER_NO_HOST');
    expect(network).toHaveBeenCalledOnce();
  });

  it('streams the chat and counts a cancelled answer', async () => {
    const part = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
    network.mockResolvedValue(new Response(`${part('One ')}${part('two')}`));
    const received: string[] = [];
    for await (const text of streamOpenRouter(QUESTION)) {
      received.push(text);
      break;
    }
    expect(received).toEqual(['One ']);
    expect(sent().body).toMatchObject({ stream: true, provider: { data_collection: 'deny' } });
    expect(getCostSummary().byProvider.openrouter?.calls).toBe(1);
  });

  it('asks for the list of models without the key', async () => {
    const model = { id: 'a/b', name: 'B', context_length: 1000, architecture: { output_modalities: ['text'] }, pricing: { prompt: '0', completion: '0' } };
    network.mockResolvedValue(json({ data: [model] }));
    await expect(loadOpenRouterCatalog()).resolves.toMatchObject({ models: [{ id: 'a/b', free: true }] });
    expect(sent().url).toBe('https://openrouter.ai/api/v1/models?limit=1000');
    expect(sent().headers.get('Authorization')).toBeNull();
    localStorage.clear();
  });

  it('does not open a request that was cancelled before', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(streamOpenRouter(QUESTION, { signal: controller.signal }).next()).rejects.toMatchObject({ name: 'AbortError' });
    expect(network).not.toHaveBeenCalled();
  });

  it.each([
    [200, { ok: true, models: undefined }],
    [401, { ok: false, error: 'INVALID_KEY' }],
    [500, { ok: false, error: 'HTTP_500' }],
  ])('checks a key where only a valid one gets an answer (status %i)', async (status, result) => {
    network.mockResolvedValue(json({ data: { label: 'test' } }, status));
    await expect(testProviderConnection('openrouter', KEY)).resolves.toEqual(result);
    expect(sent().url).toBe('https://openrouter.ai/api/v1/key');
    expect(sent().headers.get('Authorization')).toBe(`Bearer ${KEY}`);
  });
});
