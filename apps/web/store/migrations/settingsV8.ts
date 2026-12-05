import type { PersistedState } from 'redux-persist';
import type { AppearancePreference } from '@/types';

interface SettingsV7 {
  config?: Record<string, unknown>;
}

const APPEARANCE_PREFERENCES: ReadonlySet<string> = new Set(['dark', 'light', 'system']);

function resolveAppearancePreference(raw: unknown): AppearancePreference {
  return typeof raw === 'string' && APPEARANCE_PREFERENCES.has(raw)
    ? (raw as AppearancePreference)
    : 'dark';
}

/** Settings persist migration v7 to v8: preserve legacy dark appearance and sanitize stored values (#225). */
export function migrateSettingsV7ToV8(persisted: PersistedState): PersistedState {
  const state = persisted as (NonNullable<PersistedState> & SettingsV7) | undefined;
  if (!state?.config) return persisted;
  const migrated: NonNullable<PersistedState> & SettingsV7 = {
    ...state,
    config: {
      ...state.config,
      appearancePreference: resolveAppearancePreference(state.config.appearancePreference),
    },
  };
  return migrated;
}
