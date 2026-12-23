import { beforeEach, describe, expect, it, vi } from 'vitest';

const { generateContent, createChat, created } = vi.hoisted(() => ({ generateContent: vi.fn(), createChat: vi.fn(), created: vi.fn() }));
vi.mock('@google/genai', async (original) => ({
  ...(await original<typeof import('@google/genai')>()),
  GoogleGenAI: class {
    constructor(options: unknown) {
      created(options);
    }
    models = { generateContent };
    chats = { create: createChat };
  },
}));
vi.mock('../../services/secureApiKeyService', () => ({ secureApiKeyService: { getApiKey: vi.fn().mockResolvedValue('test-key') } }));
vi.mock('../../services/dbService', () => ({
  dbService: new Proxy({}, { get: (_, name) => (String(name).startsWith('save') ? saved : vi.fn().mockResolvedValue(null)) }),
}));
// The hourly limit of the app would end this file early; it has its own tests.
vi.mock('../../services/aiCostService', async (original) => ({
  ...(await original<typeof import('../../services/aiCostService')>()), checkRateLimit: vi.fn(),
}));
const saved = vi.hoisted(() => vi.fn());

import {
  analyzeMediaWithGemini, analyzeTheoryWithGemini, enhanceTheoryContent, generateSatireTheory,
  generateTheoryImage, resetChatSession, streamChatWithSkeptic,
} from '../../services/geminiService';
import { MEDIA_ITEMS } from '../../data/media';
import { getStaticTheories } from '../../utils/theoryCatalog';
import { RETIRED_MODEL_IDS } from '../../config/aiModels';

const theory = getStaticTheories('en')[0];
const reply = (value: unknown) => ({ text: typeof value === 'string' ? value : JSON.stringify(value), candidates: [] });
const chat = async (model?: string) => {
  resetChatSession();
  createChat.mockReturnValue({ sendMessageStream: async () => [{ text: 'Hi' }] });
  let text = '';
  for await (const chunk of streamChatWithSkeptic([], 'hello', 'en', { model })) text += chunk;
  return text;
};
const calls: Record<string, () => Promise<unknown>> = {
  analysis: () => analyzeTheoryWithGemini(theory, 'en', { model: 'gemini-3.1-flash' }),
  media: () => analyzeMediaWithGemini(MEDIA_ITEMS[0], 'en', { model: 'claude-opus-5-5' }),
  satire: () => generateSatireTheory('en', { topic: 'x' }),
  tags: () => enhanceTheoryContent(theory.title, theory.shortDescription, 'TAGS', 'en'),
  image: () => generateTheoryImage(theory, 'en'),
};

beforeEach(() => {
  vi.clearAllMocks();
  saved.mockResolvedValue(undefined);
  generateContent.mockResolvedValue(reply({ title: 'T', content: 'C', tags: ['a'] }));
});

describe('requests to Gemini', () => {
  it.each(Object.keys(calls))('%s uses a current model and no ignored parameter', async (name) => {
    await calls[name]();
    const [{ model, config }] = generateContent.mock.calls[0];
    expect(model).toMatch(/^gemini-/);
    expect(Object.keys(RETIRED_MODEL_IDS)).not.toContain(model);
    for (const key of ['temperature', 'topP', 'topK']) expect(config).not.toHaveProperty(key);
    expect(config.thinkingConfig ?? {}).not.toHaveProperty('thinkingBudget');
  });

  it('returns the final image with its own type, not an interim one', async () => {
    const parts = [
      { thought: true, inlineData: { mimeType: 'image/png', data: 'ZHJhZnQ=' } },
      { text: 'Done' },
      { inlineData: { mimeType: 'image/jpeg', data: 'ZmluYWw=' } },
    ];
    generateContent.mockResolvedValue({ candidates: [{ content: { parts } }] });
    await expect(generateTheoryImage(theory, 'en')).resolves.toBe('data:image/jpeg;base64,ZmluYWw=');
    generateContent.mockResolvedValue({ candidates: [{ content: { parts: parts.slice(0, 2) } }] });
    await expect(generateTheoryImage(theory, 'en')).resolves.toBeNull();
  });

  it('turns the stored budget into a documented level', async () => {
    await analyzeTheoryWithGemini(theory, 'en', { thinkingBudget: 8192 });
    expect(generateContent.mock.calls[0][0].config.thinkingConfig).toEqual({ thinkingLevel: 'HIGH' });
  });

  it('uses the effort for media as well', async () => {
    await analyzeMediaWithGemini(MEDIA_ITEMS[0], 'en', { thinkingBudget: 8192 });
    expect(generateContent.mock.calls[0][0].config.thinkingConfig).toEqual({ thinkingLevel: 'HIGH' });
  });

  it('sends no level to a model that the catalog does not know', async () => {
    await analyzeTheoryWithGemini(theory, 'en', { model: 'gemini-future' });
    expect(generateContent.mock.calls[0][0]).toMatchObject({ model: 'gemini-future' });
    expect(generateContent.mock.calls[0][0].config).not.toHaveProperty('thinkingConfig');
  });

  it('chats with a current model', async () => {
    await expect(chat('gemini-3.1-pro')).resolves.toBe('Hi');
    const { model, config } = createChat.mock.calls[0][0];
    expect(model).toBe('gemini-3.8-flash');
    expect(config).not.toHaveProperty('temperature');
  });

  it('returns the generated tags', async () => {
    await expect(calls.tags()).resolves.toEqual(['a']);
  });

  it('starts a new session when the effort changes, and keeps it otherwise', async () => {
    resetChatSession();
    createChat.mockReturnValue({ sendMessageStream: async () => [{ text: 'Hi' }] });
    for (const thinkingBudget of [1024, 1024, 8192, 8192, 4096]) {
      for await (const _ of streamChatWithSkeptic([], 'hello', 'en', { thinkingBudget })) void _;
    }
    const levels = createChat.mock.calls.map(([{ config }]) => config.thinkingConfig.thinkingLevel);
    expect(levels).toEqual(['LOW', 'HIGH', 'MEDIUM']);
  });

  it('starts a new session when the language changes, or it would go on in the previous one', async () => {
    resetChatSession();
    createChat.mockClear();
    createChat.mockReturnValue({ sendMessageStream: async () => [{ text: 'Hi' }] });
    for (const language of ['en', 'en', 'de'] as const) {
      for await (const _ of streamChatWithSkeptic([], 'hello', language)) void _;
    }
    const instructions = createChat.mock.calls.map(([{ config }]) => config.systemInstruction);
    expect(new Set(instructions).size).toBe(2);
    expect(instructions).toHaveLength(2);
  });


});

async function refusedChat(error: Error): Promise<void> {
  resetChatSession();
  createChat.mockReturnValue({ sendMessageStream: () => Promise.reject(error) });
  for await (const _ of streamChatWithSkeptic([], 'hello', 'en')) void _;
}

describe('a model that does not exist', () => {
  const missing = Object.assign(new Error('not found'), { status: 404 });

  it.each(['analysis', 'media', 'satire', 'image', 'tags'])('%s names the cause', async (name) => {
    generateContent.mockRejectedValue(missing);
    await expect(calls[name]()).rejects.toThrow('PROVIDER_MODEL_NOT_FOUND');
  });

  it('chat names the cause', () => expect(refusedChat(missing)).rejects.toThrow('PROVIDER_MODEL_NOT_FOUND'));
});

describe('a request that the key does not cover', () => {
  const refused = (status: number, message = 'refused') => Object.assign(new Error(message), { status });

  it.each([
    [429, 'RESOURCE_EXHAUSTED', 'PROVIDER_QUOTA'],
    [403, 'PERMISSION_DENIED', 'PROVIDER_KEY_REJECTED'],
    [400, 'API key not valid. Please pass a valid API key.', 'PROVIDER_KEY_REJECTED'],
  ])('names the cause of %i %s in every function', async (status, message, cause) => {
    generateContent.mockRejectedValue(refused(status, message));
    for (const call of Object.values(calls)) await expect(call()).rejects.toThrow(cause);
    await expect(refusedChat(refused(status, message))).rejects.toThrow(cause);
  });

  it.each([[429, 'RESOURCE_EXHAUSTED'], [400, 'Search Grounding is not supported.']])('analyzes without a search after %i %s, and says so', async (status, message) => {
    generateContent.mockRejectedValueOnce(refused(status, message)).mockResolvedValueOnce(reply({ fullDescription: 'Text' }));
    await expect(analyzeTheoryWithGemini(theory, 'en')).resolves.toMatchObject({ origin: { retrieved: false }, sources: [] });
    const [first, second] = generateContent.mock.calls.map(([request]) => request);
    expect(first.config.tools).toEqual([{ googleSearch: {} }]);
    expect(second.config).not.toHaveProperty('tools');
    expect(first.contents).toContain('Use the search');
    expect(second.contents).toContain('You cannot look anything up');
  });

  it('does not ask a second time after another error', async () => {
    generateContent.mockRejectedValue(refused(500));
    await expect(analyzeTheoryWithGemini(theory, 'en')).rejects.toThrow('refused');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it.each(['de', 'en'] as const)('sends the whole description of the longest catalog entry (%s)', async (language) => {
    const longest = getStaticTheories(language).toSorted((a, b) => b.shortDescription.length - a.shortDescription.length)[0];
    await analyzeTheoryWithGemini(longest, language);
    expect(generateContent.mock.calls[0][0].contents).toContain(longest.shortDescription.slice(-40));
  });
});

describe('answers that are not complete', () => {
  const part = JSON.stringify({ title: 'T', content: 'C', tags: ['a'], fullDescription: 'Part' });
  const answer = (finishReason?: string, blockReason?: string) => ({
    text: part, candidates: [{ finishReason }], promptFeedback: blockReason ? { blockReason } : undefined,
  });

  describe.each(Object.keys(calls))('%s', (name) => {
    it.each([
      ['MAX_TOKENS', undefined, 'PROVIDER_TRUNCATED'],
      ['SAFETY', undefined, 'PROVIDER_REFUSED'],
      ['RECITATION', undefined, 'PROVIDER_REFUSED'],
      ['PROHIBITED_CONTENT', undefined, 'PROVIDER_REFUSED'],
      [undefined, 'SAFETY', 'PROVIDER_REFUSED'],
    ])('is not accepted after %s / %s and not stored', async (finish, block, error) => {
      generateContent.mockResolvedValue(answer(finish, block));
      await expect(calls[name]()).rejects.toThrow(error);
      expect(saved).not.toHaveBeenCalled();
    });

    it.each(['STOP', 'FINISH_REASON_UNSPECIFIED', undefined])('is accepted after %s', async (finish) => {
      generateContent.mockResolvedValue(answer(finish));
      await expect(calls[name]()).resolves.not.toThrow();
    });
  });

  it.each([['MAX_TOKENS', 'PROVIDER_TRUNCATED'], ['SAFETY', 'PROVIDER_REFUSED']])('chat reports %s after the text', async (finishReason, error) => {
    resetChatSession();
    createChat.mockReturnValue({ sendMessageStream: async () => [{ text: 'Part' }, { text: '', candidates: [{ finishReason }] }] });
    let text = '';
    await expect(async () => {
      for await (const chunk of streamChatWithSkeptic([], 'hello', 'en')) text += chunk;
    }).rejects.toThrow(error);
    expect(text).toBe('Part');
  });
});

describe('client', () => {
  // SDK 3 changed the default to v1, which serves neither the Live API nor preview models.
  it('uses the API version that the models and the Live API need, for every call', async () => {
    created.mockClear();
    generateContent.mockResolvedValue(reply({}));
    await calls.tags().catch(() => undefined);
    await chat();
    expect(created.mock.calls.length).toBeGreaterThan(0);
    for (const [options] of created.mock.calls) expect(options).toEqual({ apiKey: 'test-key', apiVersion: 'v1beta' });
  });
});
