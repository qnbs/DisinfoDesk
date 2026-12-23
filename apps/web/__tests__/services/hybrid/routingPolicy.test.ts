import { describe, expect, it, vi } from 'vitest';
import {
  classifyEndpointLocality,
  classifyEngineKind,
  classifyProviderFailure,
  createAbortError,
  createHeuristicRegistry,
  executeWithHybridPolicy,
  resolveExecutionPlan,
  shouldFallbackToHeuristic,
  validateHybridEnvelope,
  type ExecuteHybridPolicyOptions,
  type HeuristicTier,
  type HybridExecutionMode,
  type HybridFailureCategory,
} from '@/services/hybrid';

function registerTier(
  registry: ReturnType<typeof createHeuristicRegistry>,
  tier: HeuristicTier,
  ruleVersion: string,
  sourceIds: string[],
) {
  registry.register<string, string>({
    taskId: 'analyzeTheory',
    tier,
    ruleVersion,
    maxInputChars: 1000,
    supportedLocales: ['de', 'en'],
    execute: (input) => ({
      data: `${tier}-heuristic:${input}`,
      abstained: false,
      sourceIds,
      retrievalMode: 'curated-catalog',
      limitations: [`Deterministic ${tier} heuristic; not AI inference.`],
    }),
  });
}

function buildTestRegistry() {
  const registry = createHeuristicRegistry();
  registerTier(registry, 'basic', 'theory-basic-v1', ['t1']);
  registerTier(registry, 'advanced', 'theory-adv-v1', ['t1', 'ref-1']);
  return registry;
}

async function runPolicy(
  overrides: Partial<ExecuteHybridPolicyOptions<string, string>> & { mode: HybridExecutionMode },
) {
  const registry = overrides.registry ?? buildTestRegistry();
  const runProvider = overrides.runProvider ?? vi.fn();
  const result = await executeWithHybridPolicy<string, string>({
    taskId: 'analyzeTheory',
    provider: 'gemini',
    language: 'en',
    input: 'sample-topic',
    registry,
    runProvider,
    ...overrides,
  });
  return { result, runProvider };
}

describe('hybrid routingPolicy (#432, #433)', () => {
  it('distinguishes loopback Ollama endpoints from LAN/remote hosts and invalid URLs', () => {
    expect(classifyEndpointLocality('http://localhost:11434')).toBe('loopback');
    expect(classifyEndpointLocality('http://127.0.0.1:11434')).toBe('loopback');
    expect(classifyEndpointLocality('http://[::1]:11434')).toBe('loopback');
    expect(classifyEndpointLocality('http://192.168.1.42:11434')).toBe('lan-or-remote');
    expect(classifyEndpointLocality('https://ollama.internal.example')).toBe('lan-or-remote');
    expect(classifyEndpointLocality('ftp://localhost:11434')).toBe('invalid');
    expect(classifyEndpointLocality('')).toBe('invalid');
  });

  it('classifies existing and planned cloud, local, and browser engines accurately', () => {
    expect(classifyEngineKind('gemini')).toBe('cloud-api');
    expect(classifyEngineKind('xai')).toBe('cloud-api');
    expect(classifyEngineKind('anthropic')).toBe('cloud-api');
    expect(classifyEngineKind('openai')).toBe('cloud-api');
    expect(classifyEngineKind('openrouter')).toBe('cloud-api');
    expect(classifyEngineKind('ollama')).toBe('local-endpoint');
    expect(classifyEngineKind('chrome')).toBe('browser-builtin');
    expect(classifyEngineKind('heuristic')).toBe('deterministic-heuristic');
  });

  it.each<[unknown, boolean, HybridFailureCategory]>([
    [createAbortError(), true, 'user-abort'],
    [new Error('Failed to fetch'), false, 'offline'],
    [new Error('HTTP 401 unauthorized api key'), true, 'auth'],
    [new Error('PROVIDER_KEY_REJECTED: 400'), true, 'auth'],
    [new Error('PROVIDER_QUOTA: no status'), true, 'quota'],
    [new Error('HTTP 429 quota exceeded'), true, 'quota'],
    [new Error('RATE_LIMIT_EXCEEDED: hourly limit'), true, 'quota'],
    ['rate_limit_exceeded: hourly limit', true, 'quota'],
    [new Error('RATE_LIMIT_EXCEEDED'), false, 'offline'],
    [new Error('Unexpected provider failure'), true, 'unknown'],
    [new Error('Request timed out (504)'), true, 'timeout'],
    [new Error('Failed to fetch'), true, 'offline'],
    [new Error('Validation failed: invalid_input'), true, 'invalid-input'],
    [new Error('Validation failed: invalid_input'), false, 'invalid-input'],
    [new Error('Unexpected token in JSON'), true, 'malformed-output'],
    [new Error('IMAGE_GEMINI_ONLY unsupported'), true, 'unsupported'],
  ])('classifies failure %s (online=%s) as %s', (err, isOnline, expected) => {
    expect(classifyProviderFailure(err, isOnline)).toBe(expected);
  });

  it.each<[HybridExecutionMode, HybridFailureCategory, boolean]>([
    ['selected-provider', 'offline', false],
    ['selected-provider', 'timeout', false],
    ['opt-in-hybrid', 'offline', true],
    ['opt-in-hybrid', 'timeout', true],
    ['opt-in-hybrid', 'auth', true],
    ['opt-in-hybrid', 'quota', true],
    ['opt-in-hybrid', 'unsupported', true],
    ['opt-in-hybrid', 'malformed-output', true],
    ['opt-in-hybrid', 'user-abort', false],
    ['opt-in-hybrid', 'invalid-input', false],
    ['opt-in-hybrid', 'unknown', false],
    ['local-only', 'offline', true],
    ['local-only', 'user-abort', false],
    ['eco', 'timeout', true],
    ['eco', 'invalid-input', false],
    ['heuristics-only', 'offline', false],
  ])('shouldFallbackToHeuristic(%s, %s) === %s', (mode, failure, expected) => {
    expect(shouldFallbackToHeuristic(mode, failure)).toBe(expected);
  });

  it('makes ZERO provider/network calls in heuristics-only mode', async () => {
    const { result, runProvider } = await runPolicy({
      mode: 'heuristics-only',
      language: 'de',
      input: 'moon-landing',
    });

    expect(runProvider).not.toHaveBeenCalled();
    expect(result.actualEngine).toBe('deterministic-heuristic');
    expect(result.data).toBe('advanced-heuristic:moon-landing');
    expect(result.fallbackReason).toBe('policy-heuristics-only');
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('blocks cloud and LAN/remote Ollama endpoints in local-only mode without transmitting off-device', async () => {
    const cloud = await runPolicy({ mode: 'local-only', provider: 'openai', input: 'chemtrails' });
    expect(cloud.runProvider).not.toHaveBeenCalled();
    expect(cloud.result.requestedEngine).toBe('cloud-api');
    expect(cloud.result.actualEngine).toBe('deterministic-heuristic');
    expect(cloud.result.fallbackReason).toBe('policy-local-only');
    expect(validateHybridEnvelope(cloud.result)).toEqual([]);

    const lanOllama = await runPolicy({
      mode: 'local-only',
      provider: 'ollama',
      endpoint: 'http://192.168.1.42:11434',
      input: 'chemtrails',
    });
    expect(lanOllama.runProvider).not.toHaveBeenCalled();
    expect(lanOllama.result.actualEngine).toBe('deterministic-heuristic');
    expect(lanOllama.result.fallbackReason).toBe('policy-local-only');
    expect(validateHybridEnvelope(lanOllama.result)).toEqual([]);
  });

  it('uses lightweight basic tier without cloud calls in eco mode', async () => {
    const { result, runProvider } = await runPolicy({ mode: 'eco', input: 'flat-earth' });

    expect(runProvider).not.toHaveBeenCalled();
    expect(result.tier).toBe('basic');
    expect(result.data).toBe('basic-heuristic:flat-earth');
    expect(result.fallbackReason).toBe('policy-eco');
  });

  it('falls back to heuristic on provider timeout in opt-in-hybrid mode and exposes fallbackReason', async () => {
    const { result, runProvider } = await runPolicy({
      mode: 'opt-in-hybrid',
      input: 'roswell',
      runProvider: vi.fn().mockRejectedValue(new Error('Request timed out')),
    });

    expect(runProvider).toHaveBeenCalledOnce();
    expect(result.requestedEngine).toBe('cloud-api');
    expect(result.actualEngine).toBe('deterministic-heuristic');
    expect(result.fallbackReason).toBe('timeout');
    expect(result.data).toBe('advanced-heuristic:roswell');
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('preserves invalid-input abstention even when offline (never falls back to heuristic)', async () => {
    const { result } = await runPolicy({
      mode: 'opt-in-hybrid',
      isOnline: false,
      runProvider: vi.fn().mockRejectedValue(new Error('Validation failed: invalid_input')),
    });

    expect(result.abstained).toBe(true);
    expect(result.actualEngine).toBe('unavailable');
    expect(result.fallbackReason).toBe('invalid-input');
    expect(result.data).toBeNull();
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('never falls back after user abort — rethrows AbortError without running heuristic', async () => {
    const controller = new AbortController();
    const runProvider = vi.fn().mockImplementation(async () => {
      controller.abort();
      throw createAbortError();
    });

    await expect(
      runPolicy({ mode: 'opt-in-hybrid', signal: controller.signal, runProvider }),
    ).rejects.toThrow(/aborted/i);
  });

  it('abstains honestly in selected-provider mode on failure instead of silently switching providers', async () => {
    const { result } = await runPolicy({
      mode: 'selected-provider',
      provider: 'anthropic',
      runProvider: vi.fn().mockRejectedValue(new Error('HTTP 401 unauthorized')),
    });

    expect(result.abstained).toBe(true);
    expect(result.actualEngine).toBe('unavailable');
    expect(result.fallbackReason).toBe('auth');
    expect(result.data).toBeNull();
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('plans local-only cleanly for verified loopback Ollama and blocks unverified/LAN/cloud targets', () => {
    expect(
      resolveExecutionPlan({
        mode: 'local-only',
        provider: 'ollama',
        endpoint: 'http://localhost:11434',
        hasHeuristic: true,
      }),
    ).toMatchObject({
      primary: 'provider',
      requestedEngine: 'local-endpoint',
      allowHeuristicFallback: true,
    });
    expect(
      resolveExecutionPlan({
        mode: 'local-only',
        provider: 'ollama',
        endpoint: 'http://192.168.1.42:11434',
        hasHeuristic: false,
      }),
    ).toMatchObject({
      primary: 'abstain',
      requestedEngine: 'local-endpoint',
      policyReason: 'policy-local-only',
    });
    expect(
      resolveExecutionPlan({ mode: 'local-only', provider: 'ollama', hasHeuristic: false }),
    ).toMatchObject({
      primary: 'abstain',
      policyReason: 'policy-local-only',
    });
    expect(
      resolveExecutionPlan({ mode: 'local-only', provider: 'gemini', hasHeuristic: false }),
    ).toMatchObject({
      primary: 'abstain',
      requestedEngine: 'cloud-api',
      policyReason: 'policy-local-only',
    });
  });
});
