import type { PersistedState } from 'redux-persist';
import { HYBRID_EXECUTION_MODES, type HybridExecutionMode } from '../../services/hybrid/types';

interface SettingsV6 {
  config?: Record<string, unknown>;
}

const VALID_MODES: ReadonlySet<string> = new Set(HYBRID_EXECUTION_MODES);

function resolveHybridMode(raw: unknown): HybridExecutionMode {
  return typeof raw === 'string' && VALID_MODES.has(raw)
    ? (raw as HybridExecutionMode)
    : 'selected-provider';
}

/** Settings persist migration v6 to v7: initializes `hybridExecutionMode` safely (#437, #442). */
export function migrateSettingsV6ToV7(persisted: PersistedState): PersistedState {
  const state = persisted as (NonNullable<PersistedState> & SettingsV6) | undefined;
  if (!state?.config) return persisted;
  const migrated: typeof state = {
    ...state,
    config: {
      ...state.config,
      hybridExecutionMode: resolveHybridMode(state.config.hybridExecutionMode),
    },
  };
  return migrated;
}
