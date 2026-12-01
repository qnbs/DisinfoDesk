import type { PersistedState } from 'redux-persist';
import { DEFAULT_MODELS, resolveModel } from '../../config/aiModels';
import { translate } from '../../i18n/translate';
import type { AIProvider, AppSettings, Language, SystemLog } from '../../types';

interface SettingsV3 {
  config?: AppSettings;
  language?: Language;
  logs?: SystemLog[];
}

const isProvider = (value: unknown): value is AIProvider => typeof value === 'string' && Object.hasOwn(DEFAULT_MODELS, value);

/**
 * Settings persist migration: v3 to v4. Replaces a stored model that its provider no longer lists
 * and records the replacement in the system log. Everything else is kept.
 */
export const MODEL_REPLACED_LOG_ID = 'settings-v4-model';

export function migrateSettingsV3ToV4(persisted: PersistedState): PersistedState {
  if (!persisted) return persisted;
  const state = persisted as NonNullable<PersistedState> & SettingsV3;
  const { config, language = 'de', logs = [] } = state;
  if (!config) return state;
  const aiProvider = isProvider(config.aiProvider) ? config.aiProvider : 'gemini';
  const aiModelVersion = resolveModel(aiProvider, config.aiModelVersion);
  if (aiModelVersion === config.aiModelVersion && aiProvider === config.aiProvider) return state;

  const replaced: SystemLog = {
    id: MODEL_REPLACED_LOG_ID,
    timestamp: new Date().toLocaleTimeString(),
    message: translate('settings.neural.modelReplaced', { from: config.aiModelVersion, to: aiModelVersion }, language),
    type: 'warning',
  };
  const notes = aiModelVersion === config.aiModelVersion ? [] : [replaced];
  const migrated: typeof state = {
    ...state,
    config: { ...config, aiProvider, aiModelVersion },
    logs: [...logs, ...notes].slice(-50),
  };
  return migrated;
}
