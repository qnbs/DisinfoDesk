import type { AIProvider } from '../types';

/** How the app names each provider wherever it says which one is at work. */
export const PROVIDER_NAMES: Readonly<Record<AIProvider, string>> = {
  gemini: 'Google Gemini',
  xai: 'xAI Grok',
  anthropic: 'Anthropic Claude',
  ollama: 'Ollama',
  chrome: 'Chrome Built-in',
};
