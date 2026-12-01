import type { PersistedState } from 'redux-persist';
import { DEFAULT_MODELS, getDefaultModel, resolveModel } from '../../config/aiModels';
import { translate } from '../../i18n/translate';
import type { AIProvider, AppSettings, Language, SystemLog } from '../../types';

interface SettingsV3 {
  config?: AppSettings;
  language?: Language;
  logs?: SystemLog[];
}

const isProvider = (value: unknown): value is AIProvider => typeof value === 'string' && Object.hasOwn(DEFAULT_MODELS, value);

/** Providers that no longer exist. Never replaced by a cloud provider: nothing may be transmitted unasked. */
const REPLACED_PROVIDERS: Readonly<Record<string, AIProvider>> = { local: 'chrome' };

export const MODEL_REPLACED_LOG_ID = 'settings-v4-model';

interface Repair {
  aiProvider: AIProvider;
  aiModelVersion: string;
  /** What the user is told; null if nothing that they chose has changed. */
  note: string | null;
}

function repair({ aiProvider: stored, aiModelVersion: from }: AppSettings, language: Language): Repair {
  const successor = Object.hasOwn(REPLACED_PROVIDERS, String(stored)) ? REPLACED_PROVIDERS[stored] : null;
  if (successor) {
    const note = translate('settings.neural.onDeviceRemoved', {}, language);
    return { aiProvider: successor, aiModelVersion: getDefaultModel(successor), note };
  }
  const aiProvider = isProvider(stored) ? stored : 'gemini';
  const to = resolveModel(aiProvider, from);
  const note = to === from ? null : translate('settings.neural.modelReplaced', { from, to }, language);
  return { aiProvider, aiModelVersion: to, note };
}

/**
 * Settings persist migration: v3 to v4, and again v4 to v5 after the on-device provider was removed. Replaces a stored model that its provider no longer lists
 * and records the replacement in the system log. Everything else is kept.
 */
export function migrateSettingsV3ToV4(persisted: PersistedState): PersistedState {
  const state = persisted as (NonNullable<PersistedState> & SettingsV3) | undefined;
  if (!state?.config) return persisted;
  const { config, language = 'de', logs = [] } = state;
  const { note, ...settings } = repair(config, language);
  if (!note && settings.aiProvider === config.aiProvider) return state;

  const timestamp = new Date().toLocaleTimeString();
  const entries: SystemLog[] = note ? [{ id: MODEL_REPLACED_LOG_ID, timestamp, message: note, type: 'warning' }] : [];
  const migrated: typeof state = { ...state, config: { ...config, ...settings }, logs: [...logs.filter(({ id }) => !entries.some((entry) => entry.id === id)), ...entries].slice(-50) };
  return migrated;
}
