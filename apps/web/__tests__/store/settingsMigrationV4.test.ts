import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../config/system';
import { MODEL_REPLACED_LOG_ID, migrateSettingsV3ToV4 } from '../../store/migrations/settingsV4';

const persisted = (config: object, rest: object = {}) =>
  ({ _persist: { version: 3, rehydrated: true }, language: 'en', logs: [], config: { ...DEFAULT_SETTINGS, ...config }, ...rest }) as never;
const migrate = (...args: Parameters<typeof persisted>) =>
  migrateSettingsV3ToV4(persisted(...args)) as unknown as { config: typeof DEFAULT_SETTINGS; logs: { id: string; message: string }[] };

describe('settings migration v3 to v4', () => {
  it.each([
    ['gemini', 'gemini-3.1-flash', 'gemini-3.8-flash'],
    ['anthropic', 'claude-sonnet-4-20250514', 'claude-sonnet-5-5'],
    ['xai', 'grok-3', 'grok-4.7'],
  ])('replaces the retired model of %s and says so', (aiProvider, aiModelVersion, expected) => {
    const { config, logs } = migrate({ aiProvider, aiModelVersion, fontSize: 'large' });
    expect(config).toMatchObject({ aiProvider, aiModelVersion: expected, fontSize: 'large' });
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ id: MODEL_REPLACED_LOG_ID });
    expect(logs[0].message).toContain(aiModelVersion);
    expect(logs[0].message).toContain(expected);
  });

  it.each([['anthropic', 'claude-opus-5-5'], ['ollama', 'qwen3:8b'], ['chrome', 'chrome-gemini-nano']])('leaves %s with %s alone', (aiProvider, aiModelVersion) => {
    const state = persisted({ aiProvider, aiModelVersion });
    expect(migrateSettingsV3ToV4(state)).toBe(state);
  });

  it.each(['openai', 'toString', '__proto__', 'constructor', '', null, 7])('repairs the unknown provider %j', (aiProvider) => {
    for (const aiModelVersion of ['x', '']) {
      expect(migrate({ aiProvider, aiModelVersion }).config).toMatchObject({ aiProvider: 'gemini' });
    }
  });

  it('does not claim a replacement if only the provider was repaired', () => {
    const { config, logs } = migrate({ aiProvider: 'openai', aiModelVersion: 'gemini-3.8-flash' });
    expect(config).toMatchObject({ aiProvider: 'gemini', aiModelVersion: 'gemini-3.8-flash' });
    expect(logs).toEqual([]);
  });

  // Somebody who chose a provider that transmits nothing must not end up with one that does.
  it.each(['local-phi3', 'local-distilbart', '', 'gemini-3.8-flash'])('replaces the on-device provider by another one on the device (%s)', (aiModelVersion) => {
    const { config, logs } = migrate({ aiProvider: 'local', aiModelVersion });
    expect(config).toMatchObject({ aiProvider: 'chrome', aiModelVersion: 'chrome-gemini-nano' });
    expect(logs).toHaveLength(1);
    expect(logs[0].message).toMatch(/Transformers\.js/);
  });

  it('keeps only the latest note about a replacement', () => {
    const earlier = { id: MODEL_REPLACED_LOG_ID, message: 'earlier', timestamp: '', type: 'warning' };
    const { logs } = migrate({ aiProvider: 'local', aiModelVersion: 'local-phi3' }, { logs: [earlier, { id: 'other' }] });
    expect(logs.map(({ id }) => id)).toEqual(['other', MODEL_REPLACED_LOG_ID]);
    expect(logs[1].message).not.toBe('earlier');
  });

  it('keeps at most 50 log entries', () => {
    const logs = Array.from({ length: 50 }, (_, i) => ({ id: String(i), message: '', timestamp: '', type: 'info' }));
    expect(migrate({ aiModelVersion: 'gemini-3.1-pro' }, { logs }).logs).toHaveLength(50);
  });

  it.each([undefined, { _persist: { version: 3, rehydrated: true } }])('accepts an empty state (%s)', (state) => {
    expect(migrateSettingsV3ToV4(state as never)).toBe(state);
  });
});
