import type { AIProvider } from '../types';

/**
 * The only place that names AI models. Cloud models verified on 2026-12-22 against
 *   https://aistudio.google.com/docs/models, /docs/pricing, /docs/deprecations, /docs/thinking
 *   https://platform.claude.com/docs/en/about-claude/models/overview, .../model-deprecations
 *   https://docs.grok.com/docs/models
 *   https://openrouter.ai/api/v1/models (on 2026-12-23; reasons for the default: ADR-0012, section 6)
 * Never add an id that is not on such a page. What a key may use is asked at runtime.
 */

/** USD per million tokens, for prompts below the long-context threshold (the app sends far less). */
export interface ModelPrice {
  input: number;
  output: number;
  /** Last day (UTC) on which this price applies. */
  until?: string;
}

export interface ModelOption {
  id: string;
  label: string;
  desc?: string;
  prices?: ModelPrice[];
  /** Accepts a reasoning effort of low, medium or high. */
  effort?: true;
}

export const PRICES_CHECKED_ON = '2026-12-22';

/** The first model of a provider is its default. */
export const PROVIDER_MODEL_OPTIONS: Record<AIProvider, [ModelOption, ...ModelOption[]]> = {
  gemini: [
    {
      id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', effort: true,
      prices: [{ input: 0.75, output: 3.75, until: '2026-12-31' }, { input: 1.5, output: 7.5 }],
    },
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen', effort: true, prices: [{ input: 1.5, output: 7.5 }] },
    { id: 'gemini-helium', label: 'Gemini Helium', effort: true, prices: [{ input: 1.5, output: 7.5 }] },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon', effort: true, prices: [{ input: 3, output: 15 }] },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', effort: true, prices: [{ input: 4, output: 20 }] },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', effort: true, prices: [{ input: 0.3, output: 2.5 }] },
  ],
  xai: [
    { id: 'grok-4.3', label: 'Grok 4.3', prices: [{ input: 1.25, output: 2.5 }] },
    { id: 'grok-4.7', label: 'Grok 4.7', prices: [{ input: 2, output: 6 }] },
  ],
  anthropic: [
    { id: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6', effort: true, prices: [{ input: 2, output: 10 }] },
    { id: 'claude-opus-5-6', label: 'Claude Opus 5.6', effort: true, prices: [{ input: 4, output: 20 }] },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', effort: true, prices: [{ input: 0.1, output: 0.5 }] },
    // Still active: whoever chose one of them keeps it, with price and effort.
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', effort: true, prices: [{ input: 2, output: 10 }] },
    { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', effort: true, prices: [{ input: 4, output: 20 }] },
  ],
  openrouter: [
    { id: 'z-ai/glm-5.3:free', label: 'GLM 5.3 (free)', desc: 'Z.ai', prices: [{ input: 0, output: 0 }] },
  ],
  ollama: [
    { id: 'llama3.2', label: 'LLaMA 3.2', desc: 'Meta' },
    { id: 'mistral', label: 'Mistral', desc: 'Mistral AI' },
    { id: 'gemma2', label: 'Gemma 2', desc: 'Google' },
    { id: 'phi3', label: 'Phi-3', desc: 'Microsoft' },
  ],
  chrome: [
    { id: 'chrome-gemini-nano', label: 'Gemini Nano (Chrome)', desc: 'On-device via Prompt API — Chrome 138+ desktop' },
    {
      id: 'chrome-gemini-nano-multilingual', label: 'Gemini Nano (Multilingual)',
      desc: 'EN/DE/JA — requires multilingual flag in Chrome',
    },
  ],
};

/** Models for single purposes; their prices are not per token and not tracked. */
export const GEMINI_IMAGE_MODEL = 'gemini-nano-banana-3';
export const GEMINI_LIVE_MODEL = 'gemini-live-1';

/** Ids that earlier versions offered or used and that the providers no longer list. */
export const RETIRED_MODEL_IDS: Readonly<Record<string, string>> = {
  'gemini-2.0-flash': 'gemini-3.8-flash',
  'gemini-2.5-flash': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.8-flash',
  'gemini-3-pro': 'gemini-3.8-flash',
  'gemini-3-pro-preview': 'gemini-3.8-flash',
  'gemini-3.1-flash': 'gemini-3.8-flash',
  'gemini-3.1-pro': 'gemini-3.8-flash',
  'gemini-3.1-flash-native-audio-preview': 'gemini-3.8-flash',
  'grok-2': 'grok-4.3',
  'grok-3': 'grok-4.7',
  'grok-3-mini': 'grok-4.3',
  'claude-sonnet-4-20250514': 'claude-sonnet-5-6',
  'claude-opus-4-20250514': 'claude-opus-5-6',
};

export const getDefaultModel = (provider: AIProvider): string => PROVIDER_MODEL_OPTIONS[provider][0].id;

export const DEFAULT_MODELS = Object.fromEntries(
  Object.entries(PROVIDER_MODEL_OPTIONS).map(([provider, [first]]) => [provider, first.id]),
) as Record<AIProvider, string>;

const CATALOG = new Map(
  (Object.entries(PROVIDER_MODEL_OPTIONS) as [AIProvider, ModelOption[]][]).flatMap(([provider, options]) =>
    options.map((option) => [option.id, { ...option, provider }] as const),
  ),
);

/** The model to call: replaces retired ids and ids of other providers, keeps ids found at runtime. */
export function resolveModel(provider: AIProvider, id?: string): string {
  if (!id) return getDefaultModel(provider);
  const current = RETIRED_MODEL_IDS[id] ?? id;
  const owner = CATALOG.get(current)?.provider ?? provider;
  return owner === provider ? current : getDefaultModel(provider);
}

/** The price on a day, or null if it is not known. */
export function priceOf(id: string, day = new Date().toISOString().slice(0, 10)): ModelPrice | null {
  return CATALOG.get(id)?.prices?.find(({ until }) => !until || day <= until) ?? null;
}

export const acceptsEffort = (id: string): boolean => CATALOG.get(id)?.effort === true;

export type Effort = 'low' | 'medium' | 'high';

/** The numbers that are stored for the three levels. */
export const EFFORT_BUDGETS: Readonly<Record<Effort, number>> = { low: 1024, medium: 4096, high: 8192 };

/** Providers no longer take a number of tokens; the stored setting selects one of three levels. */
export function effortFor(thinkingBudget = EFFORT_BUDGETS.low): Effort {
  if (thinkingBudget <= EFFORT_BUDGETS.low) return 'low';
  return thinkingBudget <= EFFORT_BUDGETS.medium ? 'medium' : 'high';
}
