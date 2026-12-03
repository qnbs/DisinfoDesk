import { describe, expect, it } from 'vitest';
import { migrateSettingsV6ToV7 } from '@/store/migrations/settingsV7';
import { rootPersistConfig } from '@/store/store';

describe('settings persist migration v6 -> v7 (#437, #442)', () => {
  it('defaults missing hybridExecutionMode to selected-provider while preserving existing settings', () => {
    const legacy = {
      _persist: { version: 6, rehydrated: true },
      config: { aiProvider: 'ollama', ollamaEndpoint: 'http://localhost:11434' },
      language: 'de',
    };
    const migrated = migrateSettingsV6ToV7(legacy as never) as unknown as {
      config: Record<string, unknown>;
      language: string;
    };
    expect(migrated.config.hybridExecutionMode).toBe('selected-provider');
    expect(migrated.config.aiProvider).toBe('ollama');
    expect(migrated.language).toBe('de');
  });

  it('preserves valid hybridExecutionMode values and sanitizes corrupted persisted values', async () => {
    const valid = {
      _persist: { version: 6, rehydrated: true },
      config: { hybridExecutionMode: 'heuristics-only' },
    };
    const migratedValid = (await rootPersistConfig.migrate(valid as never, 7)) as unknown as {
      config: Record<string, unknown>;
    };
    expect(migratedValid.config.hybridExecutionMode).toBe('heuristics-only');

    const invalid = {
      _persist: { version: 6, rehydrated: true },
      config: { hybridExecutionMode: 'bogus-mode' },
    };
    const migratedInvalid = (await rootPersistConfig.migrate(invalid as never, 7)) as unknown as {
      config: Record<string, unknown>;
    };
    expect(migratedInvalid.config.hybridExecutionMode).toBe('selected-provider');
  });
});
