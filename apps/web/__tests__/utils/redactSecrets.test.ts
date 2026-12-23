import { describe, expect, it } from 'vitest';
import settingsReducer, { addLog } from '@/store/slices/settingsSlice';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import { redactSecrets } from '@/utils/redactSecrets';

const body = 'Ab8_-'.repeat(10);
const keys = [`AQ.${body}`, `AQ.Ab8.${body}.x-Y_z`, `AIza${'x'.repeat(35)}`, `xai-${body}`, `sk-ant-api03-${body}`];

describe('redactSecrets', () => {
  it.each(keys)('removes the whole key, prefix and dots included (%s)', (key) => {
    expect(redactSecrets(`key ${key} failed`)).toBe('key [REDACTED] failed');
    expect(redactSecrets(`https://example.org/?key=${key}&alt=sse`)).toBe('https://example.org/?key=[REDACTED]&alt=sse');
    expect(redactSecrets(`{"key":"${key}"}`)).toBe('{"key":"[REDACTED]"}');
  });

  it.each(['Z9' + 'a'.repeat(28), 'z'.repeat(30), 'GX.' + 'b1'.repeat(8) + '.' + 'c_-'.repeat(5)])('removes a key of unknown format that the settings accept (%s)', (key) => {
    expect(secureApiKeyService.validateKeyFormat(key).valid).toBe(true);
    expect(redactSecrets(`token ${key} failed`)).toBe('token [REDACTED] failed');
  });

  it('keeps ordinary text', () => {
    expect(redactSecrets('GET https://generativelanguage.googleapis.com/v1beta failed')).toBe('GET https://generativelanguage.googleapis.com/v1beta failed');
    expect(redactSecrets('FAQ. Analysis failed: HTTP_401')).toBe('FAQ. Analysis failed: HTTP_401');
  });

  it.each(keys)('keeps a key out of the persisted system log (%s)', (key) => {
    const state = settingsReducer(undefined, addLog({ message: `Analysis: bad key ${key}`, type: 'error' }));
    expect(state.logs.at(-1)?.message).toBe('Analysis: bad key [REDACTED]');
  });
});
