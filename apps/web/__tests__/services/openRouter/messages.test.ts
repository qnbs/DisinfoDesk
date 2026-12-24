import { mustBeReported, namedProviderError } from '@/utils/providerErrors';
import { describe, expect, it } from 'vitest';
import { openRouterBody, openRouterError, readAnswer } from '@/services/openRouter/messages';

const MESSAGES = [{ role: 'user' as const, content: 'Hello' }];
const MODEL = 'z-ai/glm-5.3:free';

describe('requests to OpenRouter', () => {
  it('exclude hosts that collect data unless the user allows them', () => {
    expect(openRouterBody(MESSAGES, {}, MODEL).provider).toEqual({ allow_fallbacks: false, data_collection: 'deny' });
    expect(openRouterBody(MESSAGES, { zeroRetention: true }, MODEL).provider).toEqual({ allow_fallbacks: false, data_collection: 'deny', zdr: true });
    expect(openRouterBody(MESSAGES, { allowDataCollection: true }, MODEL).provider).toEqual({ allow_fallbacks: false, data_collection: 'allow' });
  });

  it('name one model and one host only and send no temperature', () => {
    const body = openRouterBody(MESSAGES, { temperature: 0.4, maxTokens: 500 }, MODEL);
    expect(body).toEqual({ model: MODEL, messages: MESSAGES, max_tokens: 16_000, provider: { allow_fallbacks: false, data_collection: 'deny' } });
  });

  it('require a host that follows the schema', () => {
    const schema = { name: 'analysis', schema: { type: 'object' } };
    expect(openRouterBody(MESSAGES, { schema, stream: true }, MODEL)).toMatchObject({
      stream: true,
      provider: { allow_fallbacks: false, data_collection: 'deny', require_parameters: true },
      response_format: { type: 'json_schema', json_schema: { name: 'analysis', strict: true, schema: { type: 'object' } } },
    });
  });
});

describe('JSON without a schema', () => {
  it('also requires a host that supports it', () => {
    expect(openRouterBody(MESSAGES, { responseFormat: 'json' }, MODEL)).toMatchObject({
      provider: { require_parameters: true }, response_format: { type: 'json_object' },
    });
  });
});

describe('answers of OpenRouter', () => {
  it('name the model, the host, the cost and the tokens', () => {
    expect(readAnswer({
      model: 'z-ai/glm-5.3', provider: 'Decart', usage: { cost: 0, prompt_tokens: 7, completion_tokens: 3 },
      choices: [{ finish_reason: 'stop', message: { content: 'Hi' } }],
    })).toEqual({ text: 'Hi', model: 'z-ai/glm-5.3', host: 'Decart', costUsd: 0, inputTokens: 7, outputTokens: 3 });
  });

  it('do not invent what was not reported', () => {
    expect(readAnswer({ choices: [{ message: { content: 'Hi' } }] })).toEqual({ text: 'Hi' });
  });

  it.each([
    [{ error: { code: 429, message: 'slow down' } }, 'PROVIDER_QUOTA'],
    [{ choices: [{ error: { code: 502, message: 'host failed' } }] }, 'PROVIDER_UNAVAILABLE'],
    [{ choices: [{ finish_reason: 'length', message: { content: 'Half an ans' } }] }, 'PROVIDER_TRUNCATED'],
    [{ choices: [{ finish_reason: 'content_filter', message: { content: '' } }] }, 'PROVIDER_REFUSED'],
    [{ choices: [{ finish_reason: 'stop', message: { refusal: 'No.' } }] }, 'PROVIDER_REFUSED'],
  ])('are refused with status 200 if they are not usable: %j', (payload, code) => {
    expect(() => readAnswer(payload)).toThrow(code);
  });
});

describe('errors of OpenRouter', () => {
  it.each([
    [401, 'User not found.', 'PROVIDER_KEY_REJECTED'],
    [402, 'Insufficient credits', 'PROVIDER_QUOTA'],
    [403, 'Key limit exceeded', 'PROVIDER_QUOTA'],
    [403, 'Your input was flagged', 'PROVIDER_REFUSED'],
    [403, 'Forbidden', 'PROVIDER_KEY_REJECTED'],
    [404, 'No endpoints found matching your data policy', 'PROVIDER_NO_HOST'],
    [404, 'Model not found', 'PROVIDER_MODEL_NOT_FOUND'],
    [429, '', 'PROVIDER_QUOTA'],
    [503, 'There is no available model provider that meets your routing requirements', 'PROVIDER_NO_HOST'],
    [503, 'Overloaded', 'PROVIDER_UNAVAILABLE'],
    [500, '', 'PROVIDER_UNAVAILABLE'],
  ])('%i "%s" becomes %s', (status, detail, code) => {
    expect(openRouterError(status, detail).message).toMatch(new RegExp(`^${code}: Provider API error ${status}`));
  });

  it.each([
    ['the limit of the day', { 'X-RateLimit-Reset': String(Date.now() + 5 * 3_600_000) }, 'free-models-per-day', 'PROVIDER_DAILY_LIMIT'],
    ['the limit per minute', { 'X-RateLimit-Reset': String(Date.now() + 30_000) }, 'free-models-per-min', 'PROVIDER_MINUTE_LIMIT'],
    ['a host without capacity', {}, 'Provider returned error', 'PROVIDER_BUSY'],
    ['a new account', {}, 'Rate limit reached: new accounts are limited to 5', 'PROVIDER_QUOTA'],
  ])('status 429 names %s', (_, headers, detail, code) => {
    const { message } = openRouterError(429, detail, new Headers(headers));
    expect(message).toMatch(new RegExp(`^${code}: Provider API error 429`));
    expect(namedProviderError(message, 'en')).not.toBeNull();
    expect(mustBeReported(new Error(message)) || code === 'PROVIDER_QUOTA').toBe(true);
  });
});
