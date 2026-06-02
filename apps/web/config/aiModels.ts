/**
 * Single source of truth for AI provider defaults and model catalogs.
 */
import type { AIProvider } from '../types';

export const DEFAULT_MODELS: Record<AIProvider, string> = {
  gemini: 'gemini-3.1-flash',
  xai: 'grok-3-mini',
  anthropic: 'claude-sonnet-4-20250514',
  ollama: 'llama3.2',
  local: 'local-phi3',
  chrome: 'chrome-gemini-nano',
};

export const PROVIDER_MODEL_OPTIONS: Record<
  AIProvider,
  { id: string; label: string; desc: string }[]
> = {
  gemini: [
    { id: 'gemini-3.1-flash', label: 'Gemini 3.1 Flash', desc: 'Fast & efficient' },
    { id: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro', desc: 'Advanced reasoning' },
  ],
  xai: [
    { id: 'grok-3-mini', label: 'Grok 3 Mini', desc: 'Fast & affordable' },
    { id: 'grok-3', label: 'Grok 3', desc: 'Full power' },
  ],
  anthropic: [
    { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4', desc: 'Balanced' },
    { id: 'claude-opus-4-20250514', label: 'Claude Opus 4', desc: 'Most capable' },
  ],
  ollama: [
    { id: 'llama3.2', label: 'LLaMA 3.2', desc: 'Meta open-source' },
    { id: 'mistral', label: 'Mistral', desc: 'European open-source' },
    { id: 'gemma2', label: 'Gemma 2', desc: 'Google open-source' },
    { id: 'phi3', label: 'Phi-3', desc: 'Microsoft compact' },
  ],
  local: [
    {
      id: 'local-phi3',
      label: 'Phi-3 Mini (Browser)',
      desc: 'Transformers.js — no API key',
    },
    {
      id: 'local-distilbart',
      label: 'DistilBART (Browser)',
      desc: 'Summaries — no API key',
    },
  ],
  chrome: [
    {
      id: 'chrome-gemini-nano',
      label: 'Gemini Nano (Chrome)',
      desc: 'On-device via Prompt API — Chrome 138+ desktop',
    },
    {
      id: 'chrome-gemini-nano-multilingual',
      label: 'Gemini Nano (Multilingual)',
      desc: 'EN/DE/JA — requires multilingual flag in Chrome',
    },
  ],
};

export const getDefaultModel = (provider: AIProvider): string =>
  DEFAULT_MODELS[provider];
