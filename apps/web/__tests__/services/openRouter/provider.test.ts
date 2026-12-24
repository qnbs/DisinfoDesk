import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultModel } from '@/config/aiModels';
import { callProvider, loadKeyLimits, loadOpenRouterCatalog, streamOpenRouter, testProviderConnection } from '@/services/aiProviderService';
import { getCostSummary } from '@/services/aiCostService';
import { readBudget, setLimit } from '@/services/openRouter/budget';
import { OPENROUTER_PRIVACY_KEY } from '@/config/storageNames';
import { setPrivacyLevel } from '@/services/openRouter/privacy';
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
  localStorage.clear();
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

  it.each([
    ['nothingStored', { allow_fallbacks: false, data_collection: 'deny', zdr: true }],
    ['noCollection', { allow_fallbacks: false, data_collection: 'deny' }],
    ['any', { allow_fallbacks: false, data_collection: 'allow' }],
  ] as const)('demands what the user chose: %s', async (level, expected) => {
    setPrivacyLevel(level);
    network.mockResolvedValue(answer('No.'));
    await callProvider('openrouter', QUESTION);
    expect(sent().body.provider).toEqual(expected);
  });

  it('falls back to the default, never to less, if the stored choice is damaged', async () => {
    localStorage.setItem(OPENROUTER_PRIVACY_KEY, 'ANY');
    network.mockResolvedValue(answer('No.'));
    await callProvider('openrouter', QUESTION);
    expect(sent().body.provider).toEqual({ allow_fallbacks: false, data_collection: 'deny' });
  });

  it('hands on the host and the cost that OpenRouter reported, also a cost of zero', async () => {
    const choices = [{ finish_reason: 'stop', message: { content: 'No.' } }];
    network.mockResolvedValueOnce(json({ model: 'm', provider: 'Example Host', usage: { cost: 0 }, choices }));
    await expect(callProvider('openrouter', QUESTION)).resolves.toEqual({ text: 'No.', provider: 'openrouter', model: 'm', host: 'Example Host', costUsd: 0 });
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

  it('names the limit of the day, which only the headers of the answer tell', async () => {
    const headers = { 'X-RateLimit-Reset': String(Date.now() + 5 * 3_600_000) };
    network.mockResolvedValue(new Response('{"error":{"code":429,"message":"Rate limit exceeded"}}', { status: 429, headers }));
    await expect(callProvider('openrouter', QUESTION)).rejects.toThrow('PROVIDER_DAILY_LIMIT');
  });

  it('streams the chat and counts a cancelled answer', async () => {
    const part = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
    network.mockResolvedValue(new Response(`${part('One ')}${part('two')}`));
    const received: string[] = [];
    const onMadeBy = vi.fn();
    for await (const text of streamOpenRouter(QUESTION, { onMadeBy })) {
      received.push(text);
      break;
    }
    expect(received).toEqual(['One ']);
    expect(onMadeBy).toHaveBeenCalledExactlyOnceWith({ provider: 'openrouter', model: MODEL });
    expect(sent().body).toMatchObject({ stream: true, provider: { data_collection: 'deny' } });
    expect(getCostSummary().byProvider.openrouter?.calls).toBe(1);
  });

  it('names the model, the host and the cost after a streamed answer, and nothing without an answer', async () => {
    const line = (data: unknown) => `data: ${JSON.stringify(data)}\n\n`;
    const onMadeBy = vi.fn();
    const read = async () => { for await (const text of streamOpenRouter(QUESTION, { onMadeBy })) void text; };
    network.mockResolvedValueOnce(new Response(
      line({ model: 'a/real', provider: 'Example Host', choices: [{ delta: { content: 'No.' } }] })
      + line({ choices: [{ delta: {}, finish_reason: 'stop' }], usage: { cost: 0.002 } }) + 'data: [DONE]\n\n'));
    await read();
    expect(onMadeBy).toHaveBeenCalledExactlyOnceWith({ provider: 'openrouter', model: 'a/real', host: 'Example Host', costUsd: 0.002 });
    network.mockResolvedValueOnce(new Response('{}', { status: 500 }));
    await expect(read()).rejects.toThrow();
    expect(onMadeBy).toHaveBeenCalledOnce();
  });

  it('asks for the list of models without the key', async () => {
    const model = { id: 'a/b', name: 'B', context_length: 1000, architecture: { output_modalities: ['text'] }, pricing: { prompt: '0', completion: '0' } };
    network.mockResolvedValue(json({ data: [model] }));
    await expect(loadOpenRouterCatalog()).resolves.toMatchObject({ models: [{ id: 'a/b', free: true }] });
    expect(sent().url).toBe('https://openrouter.ai/api/v1/models?limit=1000');
    expect(sent().headers.get('Authorization')).toBeNull();
  });

  const paid = (cost: number, finish = 'stop') =>
    json({ choices: [{ finish_reason: finish, message: { content: 'Text' } }], usage: { cost, prompt_tokens: 10, completion_tokens: 20 } });

  it('records the cost that OpenRouter reports, also for an answer that failed', async () => {
    network.mockResolvedValueOnce(paid(0.25)).mockResolvedValueOnce(paid(0.5, 'length'));
    await callProvider('openrouter', QUESTION);
    await expect(callProvider('openrouter', QUESTION)).rejects.toThrow('PROVIDER_TRUNCATED');
    expect(getCostSummary()).toMatchObject({ sessionCostUSD: 0.75, totalCalls: 2 });
    expect(getCostSummary().recentEntries[0]).toMatchObject({ reported: true, inputTokens: 10, outputTokens: 20 });
    expect(readBudget().spentUsd).toBe(0.75);
  });

  it('counts an answer without a known price as unknown, not as free', async () => {
    network.mockResolvedValue(answer('Text'));
    await callProvider('openrouter', QUESTION, { model: 'a/unlisted' });
    expect(readBudget()).toMatchObject({ spentUsd: 0, unknown: 1 });
  });

  it('sends nothing once the monthly limit is reached, except to free models', async () => {
    setLimit(0.2);
    network.mockImplementation(async () => paid(0.25));
    await callProvider('openrouter', QUESTION, { model: 'a/paid' });
    await expect(callProvider('openrouter', QUESTION, { model: 'a/paid' })).rejects.toThrow('PROVIDER_BUDGET');
    expect(network).toHaveBeenCalledOnce();
    await callProvider('openrouter', QUESTION);
    expect(network).toHaveBeenCalledTimes(2);
  });

  it('reads the limits of the key', async () => {
    network.mockResolvedValue(json({ data: { limit_remaining: 4.5, usage_monthly: 0.5, free_model_daily_requests: { remaining: 48 } } }));
    await expect(loadKeyLimits()).resolves.toEqual({ remainingUsd: 4.5, usedThisMonthUsd: 0.5, freeRequestsLeft: 48 });
    network.mockResolvedValue(json({ data: { limit_remaining: null } }));
    await expect(loadKeyLimits()).resolves.toMatchObject({ remainingUsd: null, usedThisMonthUsd: undefined });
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
