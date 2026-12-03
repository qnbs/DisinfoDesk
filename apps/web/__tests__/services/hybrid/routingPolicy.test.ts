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
  type HybridExecutionMode,
  type HybridFailureCategory,
} from '@/services/hybrid';

function buildTestRegistry() {
  const registry = createHeuristicRegistry();
  registry.register<string, string>({
    taskId: 'analyzeTheory',
    tier: 'basic',
    ruleVersion: 'theory-basic-v1',
    maxInputChars: 1000,
    supportedLocales: ['de', 'en'],
    execute: (input) => ({
      data: `basic-heuristic:${input}`,
      abstained: false,
      sourceIds: ['t1'],
      retrievalMode: 'curated-catalog',
      limitations: ['Deterministic basic heuristic; not AI inference.'],
    }),
  });
  registry.register<string, string>({
    taskId: 'analyzeTheory',
    tier: 'advanced',
    ruleVersion: 'theory-adv-v1',
    maxInputChars: 1000,
    supportedLocales: ['de', 'en'],
    execute: (input) => ({
      data: `advanced-heuristic:${input}`,
      abstained: false,
      sourceIds: ['t1', 'ref-1'],
      retrievalMode: 'curated-catalog',
      limitations: ['Deterministic evidence-first heuristic; not AI inference.'],
    }),
  });
  return registry;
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
    [new Error('HTTP 429 quota exceeded'), true, 'quota'],
    [new Error('Request timed out (504)'), true, 'timeout'],
    [new Error('Failed to fetch'), true, 'offline'],
    [new Error('Validation failed: invalid_input'), true, 'invalid-input'],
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
    ['local-only', 'offline', true],
    ['local-only', 'user-abort', false],
    ['eco', 'timeout', true],
    ['eco', 'invalid-input', false],
    ['heuristics-only', 'offline', false],
  ])('shouldFallbackToHeuristic(%s, %s) === %s', (mode, failure, expected) => {
    expect(shouldFallbackToHeuristic(mode, failure)).toBe(expected);
  });

  it('makes ZERO provider/network calls in heuristics-only mode', async () => {
    const registry = buildTestRegistry();
    const runProvider = vi.fn();

    const result = await executeWithHybridPolicy({
      taskId: 'analyzeTheory',
      mode: 'heuristics-only',
      provider: 'gemini',
      language: 'de',
      input: 'moon-landing',
      registry,
      runProvider,
    });

    expect(runProvider).not.toHaveBeenCalled();
    expect(result.actualEngine).toBe('deterministic-heuristic');
    expect(result.data).toBe('advanced-heuristic:moon-landing');
    expect(result.fallbackReason).toBe('policy-heuristics-only');
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('never escalates to cloud providers in local-only mode', async () => {
    const registry = buildTestRegistry();
    const runProvider = vi.fn();

    const result = await executeWithHybridPolicy({
      taskId: 'analyzeTheory',
      mode: 'local-only',
      provider: 'openai',
      language: 'en',
      input: 'chemtrails',
      registry,
      runProvider,
    });

    expect(runProvider).not.toHaveBeenCalled();
    expect(result.requestedEngine).toBe('cloud-api');
    expect(result.actualEngine).toBe('deterministic-heuristic');
    expect(result.fallbackReason).toBe('policy-local-only');
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('uses lightweight basic tier without cloud calls in eco mode', async () => {
    const registry = buildTestRegistry();
    const runProvider = vi.fn();

    const result = await executeWithHybridPolicy({
      taskId: 'analyzeTheory',
      mode: 'eco',
      provider: 'gemini',
      language: 'en',
      input: 'flat-earth',
      registry,
      runProvider,
    });

    expect(runProvider).not.toHaveBeenCalled();
    expect(result.tier).toBe('basic');
    expect(result.data).toBe('basic-heuristic:flat-earth');
    expect(result.fallbackReason).toBe('policy-eco');
  });

  it('falls back to heuristic on provider timeout in opt-in-hybrid mode and exposes fallbackReason', async () => {
    const registry = buildTestRegistry();
    const runProvider = vi.fn().mockRejectedValue(new Error('Request timed out'));

    const result = await executeWithHybridPolicy({
      taskId: 'analyzeTheory',
      mode: 'opt-in-hybrid',
      provider: 'gemini',
      language: 'en',
      input: 'roswell',
      registry,
      runProvider,
    });

    expect(runProvider).toHaveBeenCalledOnce();
    expect(result.requestedEngine).toBe('cloud-api');
    expect(result.actualEngine).toBe('deterministic-heuristic');
    expect(result.fallbackReason).toBe('timeout');
    expect(result.data).toBe('advanced-heuristic:roswell');
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('never falls back after user abort — rethrows AbortError without running heuristic', async () => {
    const registry = buildTestRegistry();
    const controller = new AbortController();
    const runProvider = vi.fn().mockImplementation(async () => {
      controller.abort();
      throw createAbortError();
    });

    await expect(
      executeWithHybridPolicy({
        taskId: 'analyzeTheory',
        mode: 'opt-in-hybrid',
        provider: 'gemini',
        language: 'en',
        input: 'roswell',
        signal: controller.signal,
        registry,
        runProvider,
      }),
    ).rejects.toThrow(/aborted/i);
  });

  it('abstains honestly in selected-provider mode on failure instead of silently switching providers', async () => {
    const registry = buildTestRegistry();
    const runProvider = vi.fn().mockRejectedValue(new Error('HTTP 401 unauthorized'));

    const result = await executeWithHybridPolicy({
      taskId: 'analyzeTheory',
      mode: 'selected-provider',
      provider: 'anthropic',
      language: 'en',
      input: 'moon',
      registry,
      runProvider,
    });

    expect(result.abstained).toBe(true);
    expect(result.actualEngine).toBe('unavailable');
    expect(result.fallbackReason).toBe('auth');
    expect(result.data).toBeNull();
    expect(validateHybridEnvelope(result)).toEqual([]);
  });

  it('plans local-only cleanly for local endpoints (ollama) and blocks cloud without heuristic', () => {
    expect(resolveExecutionPlan({ mode: 'local-only', provider: 'ollama', hasHeuristic: true })).toMatchObject({
      primary: 'provider',
      requestedEngine: 'local-endpoint',
      allowHeuristicFallback: true,
    });
    expect(resolveExecutionPlan({ mode: 'local-only', provider: 'gemini', hasHeuristic: false })).toMatchObject({
      primary: 'abstain',
      requestedEngine: 'cloud-api',
      policyReason: 'policy-local-only',
    });
  });
});
