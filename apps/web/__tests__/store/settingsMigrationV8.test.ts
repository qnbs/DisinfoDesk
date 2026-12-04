import { describe, expect, it } from 'vitest';
import { migrateSettingsV7ToV8 } from '@/store/migrations/settingsV8';
import { rootPersistConfig } from '@/store/store';

describe('settings persist migration v7 -> v8 (#225)', () => {
  it('preserves legacy dark appearance and unrelated persisted data', async () => {
    const legacy = {
      _persist: { version: 7, rehydrated: true },
      config: { aiProvider: 'ollama', ollamaEndpoint: 'http://localhost:11434', hasAgeConsent: true },
      language: 'de',
      activeTab: 'INTERFACE',
    };
    const migrated = await rootPersistConfig.migrate(legacy as never, 8) as typeof legacy;
    expect(migrated.config).toEqual({
      ...legacy.config,
      appearancePreference: 'dark',
    });
    expect(migrated).toMatchObject({ language: 'de', activeTab: 'INTERFACE' });
  });

  it.each(['dark', 'light', 'system'] as const)('preserves the valid %s preference', (preference) => {
    const migrated = migrateSettingsV7ToV8({
      _persist: { version: 7, rehydrated: true },
      config: { appearancePreference: preference },
    } as never) as unknown as { config: Record<string, unknown> };
    expect(migrated.config.appearancePreference).toBe(preference);
  });

  it('sanitizes corrupt appearance values to dark without dropping other settings', () => {
    const migrated = migrateSettingsV7ToV8({
      _persist: { version: 7, rehydrated: true },
      config: { appearancePreference: 'ultraviolet', aiProvider: 'gemini' },
    } as never) as unknown as { config: Record<string, unknown> };
    expect(migrated.config).toEqual({ appearancePreference: 'dark', aiProvider: 'gemini' });
  });
});
