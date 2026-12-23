import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEORIES_EN_FULL } from '@/data/enriched';
import { DEFAULT_SETTINGS, MEDIA_ITEMS } from '@/constants';
import * as orchestration from '@/services/aiOrchestrationService';
import { analyzeTheoryRouted, storedAnalysis } from '@/services/aiOrchestrationService';
import { streamRoutedChat } from '@/services/chatRoutingService';
import { updateExecutionSettings } from '@/services/hybrid/executionAccess';
import type { StoredAnalysis } from '@/types';

const sdk = vi.hoisted(() => ({ generate: vi.fn(), createChat: vi.fn() }));
const analyses = vi.hoisted(() => new Map<string, StoredAnalysis>());
vi.mock('@/services/dbService', () => ({
  dbService: {
    getAnalysis: async (id: string) => analyses.get(id),
    saveAnalysis: async (record: StoredAnalysis, signal: AbortSignal) => {
      signal.throwIfAborted();
      analyses.set(record.id, structuredClone(record));
    },
  },
}));
vi.mock('@google/genai', async (importOriginal) => ({
  ...await importOriginal<typeof import('@google/genai')>(),
  GoogleGenAI: class {
    models = { generateContent: sdk.generate };
    chats = { create: sdk.createChat };
  },
}));

afterEach(() => {
  updateExecutionSettings(DEFAULT_SETTINGS);
  vi.restoreAllMocks();
  sdk.generate.mockReset();
  sdk.createChat.mockReset();
  analyses.clear();
  vi.unstubAllGlobals();
});

describe('hybrid orchestration & chat routing integration (#435, #436, #437)', () => {
  it('runs analyzeTheoryRouted in heuristics-only mode with ZERO fetch calls and CURATED/NOTICE provenance', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    const t4 = THEORIES_EN_FULL.find((t) => t.id === 't4');
    if (!t4) throw new Error('Missing t4');

    const detail = await analyzeTheoryRouted(t4, 'en', {
      provider: 'gemini',
      hybridExecutionMode: 'heuristics-only',
      forceRefresh: true,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(detail.id).toBe('t4');
    expect(detail.evidenceTier).toBe('LIMITED');
    expect(detail.sources.some((s) => s.provenance === 'CURATED')).toBe(true);
    expect(detail.sources.at(-1)?.provenance).toBe('NOTICE');
    const stored = await storedAnalysis(t4.id);
    expect(stored?.detail).toEqual(detail);
    expect(stored?.execution).toMatchObject({
      actualEngine: 'deterministic-heuristic', requestedMode: 'heuristics-only',
      modelOrRuleVersion: 'evidence-claim-adv-v2',
    });
    fetchSpy.mockRestore();
  });

  it('blocks LAN/remote Ollama endpoints in local-only mode without transmitting off-device', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    const t42 = THEORIES_EN_FULL.find((t) => t.id === 't42');
    if (!t42) throw new Error('Missing t42');

    const detail = await analyzeTheoryRouted(t42, 'en', {
      provider: 'ollama',
      ollamaEndpoint: 'http://192.168.1.50:11434',
      hybridExecutionMode: 'local-only',
      forceRefresh: true,
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(detail.id).toBe('t42');
    expect(detail.sources.some((s) => s.provenance === 'CURATED')).toBe(true);
    fetchSpy.mockRestore();
  });

  it('streams offline Debunk-Bot research brief in heuristics-only mode with ZERO network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    let output = '';

    for await (const chunk of streamRoutedChat(
      [],
      'What primary archive documents exist for Area 51 U-2 2013?',
      'en',
      {
        provider: 'gemini',
        hybridExecutionMode: 'heuristics-only',
      },
    )) {
      output += chunk;
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(output).toContain('not AI inference');
    expect(output).toContain('/archive/t42');
    fetchSpy.mockRestore();
  });

  it('falls back to offline Debunk-Bot assistant in opt-in-hybrid mode when provider call fails', async () => {
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'ollama', hybridExecutionMode: 'opt-in-hybrid' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Failed to fetch'));
    let output = '';

    for await (const chunk of streamRoutedChat(
      [],
      'Tunguska 1908 Nature asteroid',
      'en',
      {
        provider: 'ollama',
        ollamaEndpoint: 'http://localhost:11434',
        hybridExecutionMode: 'opt-in-hybrid',
      },
    )) {
      output += chunk;
    }

    expect(output).toContain('/archive/t55');
    expect(output).toContain('not AI inference');
    fetchSpy.mockRestore();
  });

  it('falls back before transport when the app quota is reached in opt-in hybrid', async () => {
    const cost = await import('@/services/aiCostService');
    vi.spyOn(cost, 'checkRateLimit').mockImplementation(() => { throw new Error('RATE_LIMIT_EXCEEDED: hourly limit'); });
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'xai', hybridExecutionMode: 'opt-in-hybrid' });
    const theory = THEORIES_EN_FULL.find(({ id }) => id === 't42')!;
    const config = { provider: 'xai', hybridExecutionMode: 'opt-in-hybrid' } as const;
    const record = await orchestration.analyzeTheoryRecord(theory, 'en', config);
    expect(record.execution).toMatchObject({ actualEngine: 'deterministic-heuristic', fallbackReason: 'quota' });
    let output = '';
    for await (const chunk of streamRoutedChat([], 'Area 51', 'en', config)) output += chunk;
    expect(output).toContain('/archive/t42');
    await expect(analyzeTheoryRouted(theory, 'en', { ...config, hybridExecutionMode: 'selected-provider' }))
      .rejects.toThrow('RATE_LIMIT_EXCEEDED');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('includes user-created theories passed via config.theories in offline Debunk-Bot retrieval', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    let output = '';

    for await (const chunk of streamRoutedChat(
      [],
      'Check the Orbital Kelp Relay note',
      'en',
      {
        provider: 'gemini',
        hybridExecutionMode: 'heuristics-only',
        theories: [
          {
            id: 'user-draft-kelp-1',
            title: 'Orbital Kelp Relay Draft',
            shortDescription: 'Personal workspace draft investigating an orbital kelp relay claim.',
            category: 'MODERN_MYTHS',
            dangerLevel: 'Low',
            popularity: 15,
            tags: ['kelp', 'orbital'],
            isUserCreated: true,
          },
        ],
      },
    )) {
      output += chunk;
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(output).toContain('/archive/user-draft-kelp-1');
    expect(output).toContain('not AI inference');
    fetchSpy.mockRestore();
  });

  it.each([
    ['en', 'What about its funding?'],
    ['de', 'Wie steht es um dessen Finanzierung?'],
  ] as const)('resolves a bounded user follow-up in %s without provider access', async (language, message) => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    let output = '';
    for await (const chunk of streamRoutedChat([], message, language, {
      provider: 'gemini', hybridExecutionMode: 'heuristics-only', recentUserTurns: ['Open t42 in the archive'],
    })) output += chunk;
    expect(output).toContain('/archive/t42');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('asks which subject the user means when a prior turn names two entries', async () => {
    let output = '';
    for await (const chunk of streamRoutedChat([], 'What about its funding?', 'en', {
      provider: 'gemini', hybridExecutionMode: 'heuristics-only', recentUserTurns: ['Compare t42 and t55'],
    })) output += chunk;
    expect(output).toContain('Which catalog entry or claim');
    expect(output).not.toContain('/archive/');
  });

  it.each([['en', 'What evidence is there?'], ['de', 'Welche Belege gibt es?']] as const)(
    'uses the active catalog entry for a generic evidence question in %s', async (language, message) => {
      let output = '';
      for await (const chunk of streamRoutedChat([], message, language, {
        provider: 'gemini', hybridExecutionMode: 'heuristics-only', offlineContextId: 't42',
      })) output += chunk;
      expect(output).toContain('/archive/t42');
    },
  );

  it('rebuilds the selected Gemini session from displayed history after an offline answer', async () => {
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue(`AIza${'x'.repeat(35)}`);
    sdk.createChat.mockReturnValue({ sendMessageStream: async () => [{ text: 'Model reply' }] });
    for await (const _ of streamRoutedChat([], 'First question', 'en', { provider: 'gemini' })) void _;
    for await (const _ of streamRoutedChat([], 'Area 51', 'en', {
      provider: 'gemini', hybridExecutionMode: 'heuristics-only',
    })) void _;
    for await (const _ of streamRoutedChat(['First question', 'Model reply', 'Area 51', 'Local reply'], 'Next', 'en', {
      provider: 'gemini',
    })) void _;
    expect(sdk.createChat).toHaveBeenCalledTimes(2);
    expect(sdk.createChat.mock.lastCall?.[0].history.at(-1)).toEqual({ role: 'model', parts: [{ text: 'Local reply' }] });
  });

  it('does not append an offline brief after a provider stream has already yielded partial chunks', async () => {
    const chromeMod = await import('@/services/chromeBuiltInService');
    const spy = vi.spyOn(chromeMod, 'streamChromeBuiltInChat').mockImplementation(async function* () {
      yield 'Partial AI reply ';
      throw new Error('Failed to fetch');
    });

    const received: string[] = [];
    await expect(async () => {
      for await (const chunk of streamRoutedChat([], 'Area 51 U-2 2013', 'en', {
        provider: 'chrome',
        hybridExecutionMode: 'opt-in-hybrid',
      })) {
        received.push(chunk);
      }
    }).rejects.toThrow('Failed to fetch');

    expect(received).toEqual(['Partial AI reply ']);
    spy.mockRestore();
  });
});

describe('app-wide execution policy', () => {
  it.each(['heuristics-only', 'local-only', 'eco'] as const)('blocks unsupported Gemini operations in %s before credentials', async (mode) => {
    const { connectLiveSession, generateTheoryImage } = await import('@/services/geminiService');
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    const key = vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue(`AIza${'x'.repeat(35)}`);
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    vi.stubGlobal('WebSocket', vi.fn());
    const config = { provider: 'gemini', hybridExecutionMode: mode } as const;
    const theory = THEORIES_EN_FULL[0];
    await expect(orchestration.generateSatireRouted('en', undefined, config)).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    await expect(orchestration.generateTheoryImageRouted(theory, 'en', config)).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    await expect(orchestration.enhanceTheoryContentRouted('Title', 'Draft', 'TAGS', 'en', config)).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    await expect(orchestration.analyzeMediaRouted(MEDIA_ITEMS[0], 'en', config)).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    await expect(connectLiveSession(vi.fn(), vi.fn(), 'en', undefined, config)).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: mode });
    await expect(generateTheoryImage(theory, 'en')).rejects.toThrow('AI_POLICY_UNAVAILABLE');
    expect(await secureApiKeyService.testApiKey(`AIza${'x'.repeat(35)}`)).toMatchObject({ ok: false });
    expect(key).not.toHaveBeenCalled();
    expect(sdk.generate).not.toHaveBeenCalled();
    expect(WebSocket).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('prevents redirects for explicitly selected Ollama inference', async () => {
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'ollama' });
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: '{"title":"Fictional title","content":"Fictional scenario"}' }, finish_reason: 'stop' }],
    })));
    await expect(orchestration.generateSatireRouted('en', undefined, {
      provider: 'ollama', ollamaEndpoint: 'http://127.0.0.1:11434/',
    })).resolves.toMatchObject({ title: 'Fictional title' });
    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:11434/v1/chat/completions', expect.objectContaining({
      method: 'POST', redirect: 'error',
    }));
  });

  it.each(['http://127.0.0.1:11434', 'http://[::1]:11434', 'http://localhost@another.example:11434', 'http://localhost:65536'])(
    'keeps unverified or malformed Ollama destinations out of local-only inference (%s)',
    async (ollamaEndpoint) => {
      const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
      await expect(orchestration.generateSatireRouted('en', undefined, {
        provider: 'ollama', hybridExecutionMode: 'local-only', ollamaEndpoint,
      })).rejects.toThrow('AI_POLICY_UNAVAILABLE');
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('uses browser inference in local-only mode only when the model is already installed', async () => {
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'chrome', hybridExecutionMode: 'local-only' });
    const availability = vi.fn().mockResolvedValue('downloadable');
    const prompt = vi.fn().mockResolvedValue('On-device revision');
    const create = vi.fn().mockResolvedValue({ prompt, destroy: vi.fn() });
    vi.stubGlobal('LanguageModel', { availability, create });
    const config = { provider: 'chrome', hybridExecutionMode: 'local-only' } as const;
    await expect(orchestration.enhanceTheoryContentRouted('Title', 'Draft', 'EXPAND', 'en', config)).rejects.toThrow('MODEL_UNAVAILABLE');
    expect(create).not.toHaveBeenCalled();
    availability.mockResolvedValue('available');
    await expect(orchestration.enhanceTheoryContentRouted('Title', 'Draft', 'EXPAND', 'en', config)).resolves.toBe('On-device revision');
    expect(create).toHaveBeenCalledOnce();
    expect(prompt).toHaveBeenCalledOnce();
  });

  it('keeps an initialized Chrome session usable after its first caller is cancelled', async () => {
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'chrome', hybridExecutionMode: 'local-only' });
    const controller = new AbortController();
    const destroy = vi.fn();
    const prompt = vi.fn().mockResolvedValue('On-device revision');
    const create = vi.fn().mockResolvedValue({ prompt, destroy });
    vi.stubGlobal('LanguageModel', { availability: vi.fn().mockResolvedValue('available'), create });
    const config = { provider: 'chrome', hybridExecutionMode: 'local-only' } as const;
    await orchestration.enhanceTheoryContentRouted('Title', 'Draft', 'EXPAND', 'en', { ...config, signal: controller.signal });
    controller.abort();
    expect(create.mock.lastCall?.[0].signal.aborted).toBe(false);
    await expect(orchestration.enhanceTheoryContentRouted('Title', 'Draft', 'EXPAND', 'en', config)).resolves.toBe('On-device revision');
    expect(create).toHaveBeenCalledOnce();
    updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: 'heuristics-only' });
    expect(destroy).toHaveBeenCalledOnce();
  });

  it('allows an explicit Chrome download to finish after 30 seconds', async () => {
    const { testChromeBuiltInConnection } = await import('@/services/chromeBuiltInService');
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'chrome' });
    vi.useFakeTimers();
    try {
      let finish!: (session: { destroy: () => void }) => void;
      const create = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
      vi.stubGlobal('LanguageModel', { availability: vi.fn().mockResolvedValue('downloadable'), create });
      const download = testChromeBuiltInConnection('en', 'chrome-gemini-nano', true);
      await vi.advanceTimersByTimeAsync(31_000);
      expect(create).toHaveBeenCalledOnce();
      finish({ destroy: vi.fn() });
      await expect(download).resolves.toEqual({ ok: true });
    } finally {
      vi.useRealTimers();
    }
  });

  it('cancels a pending Chrome download on a mode change and disposes any late session', async () => {
    const { testChromeBuiltInConnection } = await import('@/services/chromeBuiltInService');
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'chrome' });
    let finish!: (session: { destroy: () => void }) => void;
    const create = vi.fn((_options: { signal: AbortSignal }) => new Promise((resolve) => { finish = resolve; }));
    vi.stubGlobal('LanguageModel', { availability: vi.fn().mockResolvedValue('downloadable'), create });
    const connect = () => testChromeBuiltInConnection('en', 'chrome-gemini-nano', true);
    const download = connect();
    await vi.waitFor(() => expect(create).toHaveBeenCalledOnce());
    updateExecutionSettings({ ...DEFAULT_SETTINGS, aiProvider: 'chrome', hybridExecutionMode: 'local-only' });
    expect(create.mock.lastCall?.[0].signal.aborted).toBe(true);
    const destroy = vi.fn();
    finish({ destroy });
    await expect(download).resolves.toMatchObject({ ok: false });
    expect(destroy).toHaveBeenCalledOnce();
    await expect(connect()).resolves.toMatchObject({ ok: false, error: 'MODEL_UNAVAILABLE' });
    expect(create).toHaveBeenCalledOnce();
  });

  it('invalidates an in-flight Gemini analysis before a late result can be saved', async () => {
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    const { dbService } = await import('@/services/dbService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue(`AIza${'x'.repeat(35)}`);
    const save = vi.spyOn(dbService, 'saveAnalysis');
    let finish!: (value: unknown) => void;
    sdk.generate.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const result = analyzeTheoryRouted(THEORIES_EN_FULL[0], 'en', { provider: 'gemini', forceRefresh: true });
    const aborted = expect(result).rejects.toHaveProperty('name', 'AbortError');
    await vi.waitFor(() => expect(sdk.generate).toHaveBeenCalledOnce());
    updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: 'heuristics-only' });
    expect(sdk.generate.mock.calls[0][0].config.abortSignal.aborted).toBe(true);
    finish({ text: '{}', candidates: [{ finishReason: 'STOP' }] });
    await aborted;
    expect(save).not.toHaveBeenCalled();
  });

  it('cancels a superseded Ollama temperature without canceling for unrelated settings', async () => {
    const { dbService } = await import('@/services/dbService');
    const save = vi.spyOn(dbService, 'saveAnalysis');
    const settings = { ...DEFAULT_SETTINGS, aiProvider: 'ollama', aiTemperature: 0.3 } as const;
    updateExecutionSettings(settings);
    let finish!: (value: Response) => void;
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const theory = THEORIES_EN_FULL[0];
    const request = analyzeTheoryRouted(theory, 'en', orchestration.aiConfigFromSettings(settings, { forceRefresh: true }));
    const aborted = expect(request).rejects.toHaveProperty('name', 'AbortError');
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    const signal = fetch.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);

    updateExecutionSettings({ ...settings, soundEnabled: !settings.soundEnabled });
    expect(signal?.aborted).toBe(false);
    updateExecutionSettings({ ...settings, aiTemperature: 0.8 });
    expect(signal?.aborted).toBe(true);
    finish(Response.json({ message: { content: '{}' } }));
    await aborted;
    expect(save).not.toHaveBeenCalled();
    await expect(storedAnalysis(theory.id)).resolves.toBeNull();
  });

  it('uses the heuristic cache only for equivalent requests and leaves older results readable', async () => {
    const { dbService } = await import('@/services/dbService');
    const t4 = THEORIES_EN_FULL.find(({ id }) => id === 't4')!;
    const previous = await analyzeTheoryRouted(t4, 'en', { provider: 'gemini', hybridExecutionMode: 'heuristics-only' });
    const get = vi.spyOn(dbService, 'getAnalysis').mockResolvedValue({
      id: t4.id, title: t4.title, timestamp: Date.now(), language: 'en',
      data: { ...previous, fullDescription: 'Earlier result with no execution provenance' },
    });
    const before = await storedAnalysis(t4.id);
    expect(before?.detail.fullDescription).toContain('Earlier result');
    const write = vi.spyOn(dbService, 'saveAnalysis');
    const config = { provider: 'gemini', hybridExecutionMode: 'heuristics-only' } as const;
    const generated = await analyzeTheoryRouted(t4, 'en', config);
    expect(generated.fullDescription).not.toContain('Earlier result');
    expect(write).toHaveBeenCalledOnce();
    get.mockRestore();
    expect(await analyzeTheoryRouted(t4, 'en', config)).toEqual(generated);
    expect(write).toHaveBeenCalledOnce();
    await analyzeTheoryRouted(t4, 'en', { ...config, forceRefresh: true });
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('refreshes a saved heuristic assessment when catalog origin or tags change at the same revision', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected transport'));
    const theory = { ...THEORIES_EN_FULL[0], originYear: '1901' };
    const config = { provider: 'gemini', hybridExecutionMode: 'heuristics-only' } as const;
    const initial = await orchestration.analyzeTheoryRecord(theory, 'en', config);
    const changedOrigin = { ...theory, originYear: '1902' };
    const updated = await orchestration.analyzeTheoryRecord(changedOrigin, 'en', config);
    expect(initial.detail.originStory).toContain('1901');
    expect(updated.detail.originStory).toContain('1902');
    expect(updated.execution?.analysisId).not.toBe(initial.execution?.analysisId);

    const changedTags = { ...changedOrigin, tags: ['Tunguska', ...changedOrigin.tags] };
    const retagged = await orchestration.analyzeTheoryRecord(changedTags, 'en', config);
    expect(retagged.execution?.analysisId).not.toBe(updated.execution?.analysisId);
    expect((await orchestration.analyzeTheoryRecord(changedTags, 'en', config)).execution?.analysisId).toBe(retagged.execution?.analysisId);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('reports an IndexedDB write failure for a successful heuristic calculation', async () => {
    const { dbService } = await import('@/services/dbService');
    vi.spyOn(dbService, 'saveAnalysis').mockRejectedValue(new Error('Storage unavailable'));
    await expect(analyzeTheoryRouted(THEORIES_EN_FULL[0], 'en', {
      provider: 'gemini', hybridExecutionMode: 'heuristics-only', forceRefresh: true,
    })).rejects.toThrow('ANALYSIS_SAVE_FAILED');
  });

  it('gives a newer request for the same theory sole ownership of the stored result', async () => {
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    const { dbService } = await import('@/services/dbService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue(`AIza${'x'.repeat(35)}`);
    const save = vi.spyOn(dbService, 'saveAnalysis');
    let finish!: (value: unknown) => void;
    sdk.generate
      .mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce({ text: '{"fullDescription":"Newer result"}' });
    const theory = THEORIES_EN_FULL[0];
    const config = { provider: 'gemini', forceRefresh: true } as const;
    const first = expect(analyzeTheoryRouted(theory, 'en', config)).rejects.toHaveProperty('name', 'AbortError');
    await vi.waitFor(() => expect(sdk.generate).toHaveBeenCalledOnce());
    const second = await analyzeTheoryRouted(theory, 'en', config);
    finish({ text: '{"fullDescription":"Obsolete result"}' });
    await first;
    expect(second.fullDescription).toContain('Newer result');
    expect((await storedAnalysis(theory.id))?.detail).toEqual(second);
    expect(save).toHaveBeenCalledOnce();
  });

  it('allows a cache read without cancelling an already running refresh', async () => {
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue(`AIza${'x'.repeat(35)}`);
    const theory = THEORIES_EN_FULL[0];
    const config = { provider: 'gemini' } as const;
    let finish!: (value: unknown) => void;
    sdk.generate
      .mockResolvedValueOnce({ text: '{"fullDescription":"Original analysis"}' })
      .mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const original = await analyzeTheoryRouted(theory, 'en', config);
    const refresh = analyzeTheoryRouted(theory, 'en', { ...config, forceRefresh: true });
    await vi.waitFor(() => expect(sdk.generate).toHaveBeenCalledTimes(2));
    expect(await analyzeTheoryRouted(theory, 'en', config)).toEqual(original);
    expect(sdk.generate.mock.lastCall?.[0].config.abortSignal.aborted).toBe(false);
    finish({ text: '{"fullDescription":"Refreshed analysis"}' });
    expect((await refresh).fullDescription).toContain('Refreshed analysis');
  });

  it.each([false, true])('closes the live socket on mode change (setup confirmed: %s)', async (confirmed) => {
    const { connectLiveSession } = await import('@/services/geminiService');
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue(`AIza${'x'.repeat(35)}`);
    const socket = {
      readyState: 0, close: vi.fn(), send: vi.fn(),
      onopen: () => undefined as void, onmessage: (_event: { data: string }) => undefined as void,
    };
    const socketFactory = vi.fn(function () { return socket; });
    vi.stubGlobal('WebSocket', Object.assign(socketFactory, { CONNECTING: 0, OPEN: 1 }));
    const onAudio = vi.fn();
    const result = connectLiveSession(onAudio, vi.fn(), 'en');
    const aborted = confirmed ? undefined : expect(result).rejects.toHaveProperty('name', 'AbortError');
    await vi.waitFor(() => expect(socketFactory).toHaveBeenCalledOnce());
    if (confirmed) {
      socket.readyState = 1;
      socket.onopen();
      socket.onmessage({ data: '{"setupComplete":{}}' });
      const session = await result;
      session.sendRealtimeInput({ audio: { data: 'sample', mimeType: 'audio/pcm;rate=16000' } });
      expect(socket.send).toHaveBeenCalledTimes(2);
      expect(JSON.parse(socket.send.mock.calls[0][0])).toMatchObject({ setup: { model: 'models/gemini-live-1' } });
    }
    updateExecutionSettings({ ...DEFAULT_SETTINGS, hybridExecutionMode: 'local-only' });
    await aborted;
    socket.readyState = 1;
    socket.onopen();
    socket.onmessage({ data: JSON.stringify({ serverContent: { modelTurn: { parts: [{ inlineData: { data: 'audio' } }] } } }) });
    expect(socket.close).toHaveBeenCalledOnce();
    expect(socket.send).toHaveBeenCalledTimes(confirmed ? 2 : 0);
    expect(onAudio).not.toHaveBeenCalled();
  });

  it.each([false, true])('names the cause when Google closes the voice session (after the start: %s)', async (started) => {
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue('test-key');
    updateExecutionSettings(DEFAULT_SETTINGS);
    const { connectLiveSession } = await import('@/services/geminiService');
    const socket = { readyState: 1, send: vi.fn(), close: vi.fn() } as unknown as WebSocket;
    vi.stubGlobal('WebSocket', Object.assign(vi.fn(function () { return socket; }), { CONNECTING: 0, OPEN: 1 }));
    const onClose = vi.fn();
    const session = connectLiveSession(vi.fn(), onClose, 'en');
    const refused = started ? undefined : expect(session).rejects.toThrow('PROVIDER_QUOTA');
    await vi.waitFor(() => expect(WebSocket).toHaveBeenCalledOnce());
    if (started) {
      socket.onmessage!({ data: '{"setupComplete":{}}' } as MessageEvent);
      await session;
    }
    socket.onerror?.(new Event('error'));
    socket.onclose!({ code: 1011, reason: 'You exceeded your current quota' } as CloseEvent);
    await refused;
    expect(onClose.mock.calls).toEqual(started ? [['PROVIDER_QUOTA']] : []);
  });

  it.each([[429, 'quota', 'PROVIDER_QUOTA'], [403, 'auth', 'PROVIDER_KEY_REJECTED']])('keeps the cause of status %i in the mode that allows rules', async (status, fallbackReason, cause) => {
    const { secureApiKeyService } = await import('@/services/secureApiKeyService');
    vi.spyOn(secureApiKeyService, 'getApiKey').mockResolvedValue('test-key');
    sdk.generate.mockReset().mockRejectedValue(Object.assign(new Error('refused'), { status }));
    const config = { provider: 'gemini', hybridExecutionMode: 'opt-in-hybrid' } as const;
    const { execution } = await orchestration.analyzeTheoryRecord(THEORIES_EN_FULL[0], 'en', config);
    expect(execution).toMatchObject({ actualEngine: 'deterministic-heuristic', fallbackReason });
    // Without any text and sources, the rules have no result either.
    const empty = { ...THEORIES_EN_FULL[0], id: 'user-empty', title: '', shortDescription: '', tags: [], isUserCreated: true };
    await expect(orchestration.analyzeTheoryRecord(empty, 'en', config)).rejects.toThrow(cause);
  });
});
