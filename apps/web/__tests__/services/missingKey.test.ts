import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMissingKeyError, missingKey } from '../../services/missingKey';
import { secureApiKeyService } from '../../services/secureApiKeyService';

const stored = (value: boolean) => vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(value);

describe('missingKey', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('names the cloud provider without a key, for tasks with and without rules', async () => {
    stored(false);
    expect(await missingKey('analyzeTheory', { provider: 'gemini' })).toBe('gemini');
    expect(await missingKey('generateSatire', { provider: 'anthropic' })).toBe('anthropic');
  });

  it('is null with a key and where nothing goes to a cloud provider', async () => {
    const ask = stored(false);
    for (const target of [
      { provider: 'ollama', ollamaEndpoint: 'http://localhost:11434' }, { provider: 'chrome' },
      { provider: 'gemini', hybridExecutionMode: 'heuristics-only' }, { provider: 'gemini', hybridExecutionMode: 'local-only' },
    ] as const) expect(await missingKey('analyzeTheory', target)).toBeNull();
    // The user has agreed to rules as a substitute.
    expect(await missingKey('debunkChat', { provider: 'xai', hybridExecutionMode: 'opt-in-hybrid' })).toBeNull();
    expect(ask).not.toHaveBeenCalled();
    stored(true);
    expect(await missingKey('analyzeTheory', { provider: 'gemini' })).toBeNull();
  });

  it('leaves the cause to the request if the storage cannot be read', async () => {
    vi.spyOn(secureApiKeyService, 'hasProviderKey').mockRejectedValue(new Error('blocked'));
    expect(await missingKey('analyzeTheory', { provider: 'gemini' })).toBeNull();
  });

  it('recognises the errors of the services', () => {
    expect(isMissingKeyError('MISSING_GEMINI_API_KEY: Please add')).toBe(true);
    expect(isMissingKeyError('MISSING_XAI_API_KEY: Please add')).toBe(true);
    expect(isMissingKeyError('PROVIDER_REFUSED')).toBe(false);
  });
});
