import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODELS, GEMINI_IMAGE_MODEL, GEMINI_LIVE_MODEL, PROVIDER_MODEL_OPTIONS, RETIRED_MODEL_IDS,
  acceptsEffort, effortFor, priceOf, resolveModel,
} from '../../config/aiModels';
import { PROVIDER_NAMES } from '../../config/providerNames';
import { DEFAULT_SETTINGS } from '../../config/system';
import type { AIProvider } from '../../types';

const providers = Object.keys(PROVIDER_MODEL_OPTIONS) as AIProvider[];
const cloud: AIProvider[] = ['gemini', 'xai', 'anthropic', 'openrouter'];
const offered = (provider: AIProvider) => PROVIDER_MODEL_OPTIONS[provider].map(({ id }) => id);
const retired = Object.keys(RETIRED_MODEL_IDS);

const MODEL_ID = /\b(gemini-\d|grok-\d|claude-(sonnet|opus|haiku|fable|\d))[\w.-]*/g;
const sources = {
  ...import.meta.glob(['../../**/*.{ts,tsx,json}', '!../../**/{node_modules,dist*,coverage,__tests__,e2e}/**'], {
    query: '?raw', import: 'default', eager: true,
  }),
} as Record<string, string>;

describe('model catalog', () => {
  it('is the only place in the app that names a cloud model', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    const offenders = Object.entries(sources)
      .filter(([path]) => !path.endsWith('/config/aiModels.ts'))
      .flatMap(([path, code]) => [...code.matchAll(MODEL_ID)].map(([id]) => `${path}: ${id}`));
    expect(offenders).toEqual([]);
  });

  it('offers and uses no retired model', () => {
    const used = [...providers.flatMap(offered), GEMINI_IMAGE_MODEL, GEMINI_LIVE_MODEL, DEFAULT_SETTINGS.aiModelVersion];
    expect(used.filter((id) => retired.includes(id))).toEqual([]);
  });

  it('replaces every retired model by one that the catalog offers', () => {
    const all = providers.flatMap(offered);
    expect(Object.values(RETIRED_MODEL_IDS).filter((id) => !all.includes(id))).toEqual([]);
  });

  it('lists each model once and starts with the default', () => {
    const all = providers.flatMap(offered);
    expect(new Set(all).size).toBe(all.length);
    for (const provider of providers) expect(offered(provider)[0]).toBe(DEFAULT_MODELS[provider]);
  });

  it('gives every cloud model a price', () => {
    for (const id of cloud.flatMap(offered)) expect(priceOf(id), id).not.toBeNull();
  });

  it('is linked from the README alongside the supported providers', () => {
    const readme = readFileSync(resolve(__dirname, '../../../../README.md'), 'utf8');
    for (const provider of providers) {
      expect(readme.split(`\n| ${PROVIDER_NAMES[provider]} |`).length - 1, provider).toBe(1);
    }
    expect(readme).toContain('](apps/web/config/aiModels.ts)');
    expect(readme.match(MODEL_ID) ?? []).toEqual([]);
    expect(retired.filter((id) => new RegExp(`${id.replaceAll('.', '\\.')}(?![\\w.-])`).test(readme))).toEqual([]);
  });
});

describe('resolveModel', () => {
  it.each<[AIProvider, string | undefined, string]>([
    ['gemini', undefined, 'gemini-3.8-flash'],
    ['gemini', '', 'gemini-3.8-flash'],
    ['gemini', 'gemini-3.1-flash', 'gemini-3.8-flash'],
    ['xai', 'grok-3-mini', 'grok-4.3'],
    ['anthropic', 'claude-sonnet-4-20250514', 'claude-sonnet-5-6'],
    ['anthropic', 'claude-opus-4-20250514', 'claude-opus-5-6'],
    // Still listed by the provider: a stored choice is not replaced.
    ['anthropic', 'claude-sonnet-5-5', 'claude-sonnet-5-5'],
    // A model of another provider would be refused.
    ['gemini', 'claude-opus-5-5', 'gemini-3.8-flash'],
    ['xai', 'gemini-3.1-pro', 'grok-4.3'],
    // Found at runtime or installed locally: not in the catalog, but valid.
    ['anthropic', 'claude-future-9', 'claude-future-9'],
    ['ollama', 'qwen3:8b', 'qwen3:8b'],
  ])('%s with %s calls %s', (provider, stored, expected) => {
    expect(resolveModel(provider, stored)).toBe(expected);
  });
});

describe('priceOf', () => {
  it('switches on the announced day', () => {
    expect(priceOf('gemini-3.8-flash', '2026-12-31')).toMatchObject({ input: 0.75, output: 3.75 });
    expect(priceOf('gemini-3.8-flash', '2027-01-01')).toMatchObject({ input: 1.5, output: 7.5 });
  });

  it.each(['claude-future-9', GEMINI_IMAGE_MODEL, 'llama3.2'])('does not guess a price for %s', (id) => {
    expect(priceOf(id)).toBeNull();
  });
});

describe('reasoning effort', () => {
  it.each([[undefined, 'low'], [0, 'low'], [1024, 'low'], [1025, 'medium'], [4096, 'medium'], [8192, 'high']])('%s is %s', (budget, effort) => {
    expect(effortFor(budget)).toBe(effort);
  });

  it('is sent only to models that document it', () => {
    expect(acceptsEffort('claude-sonnet-5-6')).toBe(true);
    expect(acceptsEffort('grok-4.3')).toBe(false);
    expect(acceptsEffort('claude-future-9')).toBe(false);
  });
});
