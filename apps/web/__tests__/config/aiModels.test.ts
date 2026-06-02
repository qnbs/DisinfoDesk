import { describe, it, expect } from 'vitest';
import { DEFAULT_MODELS, PROVIDER_MODEL_OPTIONS, getDefaultModel } from '../../config/aiModels';
import type { AIProvider } from '../../types';

const providers: AIProvider[] = ['gemini', 'xai', 'anthropic', 'ollama', 'local', 'chrome'];

describe('aiModels', () => {
  it('getDefaultModel returns configured default per provider', () => {
    for (const provider of providers) {
      expect(getDefaultModel(provider)).toBe(DEFAULT_MODELS[provider]);
    }
  });

  it('every provider has at least one model option', () => {
    for (const provider of providers) {
      expect(PROVIDER_MODEL_OPTIONS[provider].length).toBeGreaterThan(0);
      expect(PROVIDER_MODEL_OPTIONS[provider][0].id).toBe(DEFAULT_MODELS[provider]);
    }
  });
});
