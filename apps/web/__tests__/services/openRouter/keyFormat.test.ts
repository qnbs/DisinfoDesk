import { describe, expect, it } from 'vitest';
import { secureApiKeyService } from '@/services/secureApiKeyService';

// Not a real key.
const KEY = `sk-or-v1-${'0'.repeat(64)}`;

describe('the format of an OpenRouter key', () => {
  it.each([[KEY, true], ['sk-or-short', false], [`sk-ant-${'a'.repeat(40)}`, false], [`${KEY} x`, false]])('%s is accepted: %s', (key, valid) => {
    expect(secureApiKeyService.validateKeyFormat(key, 'openrouter').valid).toBe(valid);
  });
});
