import { describe, expect, it } from 'vitest';
import {
  HYBRID_SCHEMA_VERSION,
  createHeuristicRegistry,
  validateHybridEnvelope,
  type HybridResultEnvelope,
} from '@/services/hybrid';

describe('heuristicRegistry & hybrid contracts (#432, #433)', () => {
  it('explicitly abstains for unregistered tasks instead of fabricating generic answers', () => {
    const registry = createHeuristicRegistry();
    const res = registry.run<string, string>('analyzeTheory', 'sample', { language: 'en' });

    expect(res.abstained).toBe(true);
    expect(res.data).toBeNull();
    expect(res.actualEngine).toBe('unavailable');
    expect(res.fallbackReason).toBe('unregistered-task');
    expect(validateHybridEnvelope(res)).toEqual([]);
  });

  it('selects advanced over basic by default and honors eco basic tier selection', () => {
    const registry = createHeuristicRegistry();
    registry.register<string, string>({
      taskId: 'searchCatalog',
      tier: 'basic',
      ruleVersion: 'search-basic-v1',
      maxInputChars: 500,
      supportedLocales: ['de', 'en'],
      execute: (query) => ({
        data: `basic:${query}`,
        abstained: false,
        sourceIds: ['t1'],
        retrievalMode: 'local-lexical',
        limitations: ['Lexical matching only; not semantic similarity.'],
      }),
    });
    registry.register<string, string>({
      taskId: 'searchCatalog',
      tier: 'advanced',
      ruleVersion: 'search-bm25-v1',
      maxInputChars: 500,
      supportedLocales: ['de', 'en'],
      execute: (query) => ({
        data: `advanced:${query}`,
        abstained: false,
        sourceIds: ['t1', 't2'],
        retrievalMode: 'local-lexical',
        limitations: ['BM25 lexical ranking only; relevance is not credibility.'],
      }),
    });

    const adv = registry.run<string, string>('searchCatalog', 'moon', { language: 'en' });
    expect(adv.data).toBe('advanced:moon');
    expect(adv.tier).toBe('advanced');
    expect(adv.modelOrRuleVersion).toBe('search-bm25-v1');
    expect(validateHybridEnvelope(adv)).toEqual([]);

    const eco = registry.run<string, string>('searchCatalog', 'moon', { language: 'de' }, 'basic');
    expect(eco.data).toBe('basic:moon');
    expect(eco.tier).toBe('basic');
    expect(eco.modelOrRuleVersion).toBe('search-basic-v1');
    expect(validateHybridEnvelope(eco)).toEqual([]);
  });

  it('rejects oversized inputs with invalid-input abstention and respects supported locales', () => {
    const registry = createHeuristicRegistry();
    registry.register<string, string>({
      taskId: 'enhanceTheory',
      tier: 'basic',
      ruleVersion: 'enhance-v1',
      maxInputChars: 20,
      supportedLocales: ['en'],
      execute: (text) => ({
        data: text.toUpperCase(),
        abstained: false,
        sourceIds: [],
        retrievalMode: 'none',
        limitations: ['Rule-based text helper only.'],
      }),
    });

    const tooLong = registry.run<string, string>('enhanceTheory', 'a'.repeat(50), { language: 'en' });
    expect(tooLong.abstained).toBe(true);
    expect(tooLong.fallbackReason).toBe('invalid-input');
    expect(tooLong.data).toBeNull();

    const wrongLocale = registry.run<string, string>('enhanceTheory', 'short', { language: 'de' });
    expect(wrongLocale.abstained).toBe(true);
    expect(wrongLocale.fallbackReason).toBe('unsupported');
    expect(wrongLocale.data).toBeNull();
  });

  it('throws AbortError immediately on pre-aborted signal without running handler', () => {
    const registry = createHeuristicRegistry();
    let executed = false;
    registry.register<string, string>({
      taskId: 'debunkChat',
      tier: 'basic',
      ruleVersion: 'chat-v1',
      maxInputChars: 200,
      supportedLocales: ['de', 'en'],
      execute: () => {
        executed = true;
        return { data: 'ok', abstained: false, sourceIds: [], retrievalMode: 'none', limitations: ['Local'] };
      },
    });

    const controller = new AbortController();
    controller.abort();
    expect(() =>
      registry.run('debunkChat', 'hello', { language: 'en', signal: controller.signal }),
    ).toThrow(/aborted/i);
    expect(executed).toBe(false);
  });

  it('validates invalid envelope combinations via validateHybridEnvelope (#432)', () => {
    const badEnvelope: HybridResultEnvelope<string> = {
      schemaVersion: HYBRID_SCHEMA_VERSION,
      taskId: 'analyzeTheory',
      requestedMode: 'opt-in-hybrid',
      requestedEngine: 'cloud-api',
      actualEngine: 'deterministic-heuristic',
      providerId: 'heuristic',
      modelOrRuleVersion: 'v1',
      retrievalMode: 'none',
      sourceIds: [],
      abstained: true,
      limitations: [],
      timestamp: Date.now(),
      data: 'fabricated-despite-abstain',
    };

    const errors = validateHybridEnvelope(badEnvelope);
    expect(errors).toContain('Abstained result envelope must have data === null');
    expect(errors).toContain('Deterministic heuristic results must disclose at least one limitation');
  });

  it('lists registered tasks deterministically and supports unregistering tiers', () => {
    const registry = createHeuristicRegistry();
    registry.register({
      taskId: 'generateSatire',
      tier: 'basic',
      ruleVersion: 'sat-v1',
      maxInputChars: 100,
      supportedLocales: ['de', 'en'],
      execute: () => ({ data: null, abstained: true, sourceIds: [], retrievalMode: 'none', limitations: ['None'] }),
    });
    registry.register({
      taskId: 'analyzeMedia',
      tier: 'advanced',
      ruleVersion: 'media-v1',
      maxInputChars: 100,
      supportedLocales: ['de', 'en'],
      execute: () => ({ data: null, abstained: true, sourceIds: [], retrievalMode: 'none', limitations: ['None'] }),
    });

    expect(registry.listRegistered().map((r) => `${r.taskId}:${r.tier}`)).toEqual([
      'analyzeMedia:advanced',
      'generateSatire:basic',
    ]);
    registry.unregister('analyzeMedia', 'advanced');
    expect(registry.has('analyzeMedia')).toBe(false);
  });

  it('abstains safely on non-serializable inputs (functions/symbols) and unexpected handler throws', () => {
    const registry = createHeuristicRegistry();
    registry.register<unknown, string>({
      taskId: 'analyzeTheory',
      tier: 'basic',
      ruleVersion: 'throw-v1',
      maxInputChars: 100,
      supportedLocales: ['de', 'en'],
      execute: () => {
        throw new Error('unexpected internal rule bug');
      },
    });

    const fnInput = registry.run('analyzeTheory', () => 'noop', { language: 'en' });
    expect(fnInput.abstained).toBe(true);
    expect(fnInput.fallbackReason).toBe('invalid-input');
    expect(validateHybridEnvelope(fnInput)).toEqual([]);

    const thrown = registry.run('analyzeTheory', 'valid input', { language: 'en' });
    expect(thrown.abstained).toBe(true);
    expect(thrown.actualEngine).toBe('unavailable');
    expect(thrown.fallbackReason).toBe('unsupported');
    expect(thrown.data).toBeNull();
    expect(validateHybridEnvelope(thrown)).toEqual([]);
  });
});
