import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The real SDK runs here, because only what leaves the device counts: it decides which settings it sends.
vi.mock('../../services/secureApiKeyService', () => ({ secureApiKeyService: { getApiKey: vi.fn().mockResolvedValue('test-key') } }));
vi.mock('../../services/dbService', () => ({ dbService: new Proxy({}, { get: () => vi.fn().mockResolvedValue(null) }) }));
vi.mock('../../services/aiCostService', async (original) => ({
  ...(await original<typeof import('../../services/aiCostService')>()), checkRateLimit: vi.fn(),
}));

import {
  analyzeMediaWithGemini, analyzeTheoryWithGemini, enhanceTheoryContent, generateSatireTheory,
  generateTheoryImage, resetChatSession, streamChatWithSkeptic,
} from '../../services/geminiService';
import { MEDIA_ITEMS } from '../../data/media';
import { getStaticTheories } from '../../utils/theoryCatalog';

const theory = getStaticTheories('en')[0];
const network = vi.fn<typeof fetch>();

const chatTwice = async () => {
  resetChatSession();
  for (const message of ['first question', 'second question']) {
    for await (const _ of streamChatWithSkeptic([], message, 'en', { thinkingBudget: 8192 }, 'synthetic brief')) void _;
  }
};

const calls: Record<string, () => Promise<unknown>> = {
  analysis: () => analyzeTheoryWithGemini(theory, 'en'),
  media: () => analyzeMediaWithGemini(MEDIA_ITEMS[0], 'en'),
  satire: () => generateSatireTheory('en', { topic: 'x' }),
  tags: () => enhanceTheoryContent(theory.title, theory.shortDescription, 'TAGS', 'en'),
  image: () => generateTheoryImage(theory, 'en'),
  chat: chatTwice,
};

const sentBodies = () => network.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as Record<string, unknown>);

beforeEach(() => {
  network.mockReset();
  network.mockImplementation(async (input) => {
    const answer = JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: '{}' }] }, finishReason: 'STOP' }] });
    return String(input instanceof Request ? input.url : input).includes('stream')
      ? new Response(`data: ${answer}\n\n`, { headers: { 'content-type': 'text/event-stream' } })
      : new Response(answer, { headers: { 'content-type': 'application/json' } });
  });
  vi.stubGlobal('fetch', network);
});

afterEach(() => vi.unstubAllGlobals());

describe('what is sent to Google', () => {
  it.each(Object.keys(calls))('%s asks Google not to store the request', async (name) => {
    // The synthetic answer may not suit every call; the request was sent before.
    await calls[name]().catch(() => undefined);
    const bodies = sentBodies();
    expect(bodies.length).toBeGreaterThan(0);
    expect(bodies.map(({ store }) => store)).toEqual(bodies.map(() => false));
  });

  it('every chat message carries the instructions, the safety settings and the effort', async () => {
    await chatTwice();
    const bodies = sentBodies();
    expect(bodies).toHaveLength(2);
    for (const body of bodies) {
      expect(JSON.stringify(body.systemInstruction)).toContain('synthetic brief');
      expect(body.safetySettings).toHaveLength(5);
      expect(body.generationConfig).toMatchObject({ thinkingConfig: { thinkingLevel: 'HIGH' } });
    }
  });
});
