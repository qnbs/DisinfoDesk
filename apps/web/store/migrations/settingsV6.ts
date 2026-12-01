import type { PersistedState } from 'redux-persist';
import { DEFAULT_SETTINGS } from '../../config/system';
import { SETTINGS_TABS } from '../../config/settingsTabs';
import { translate } from '../../i18n/translate';
import type { Language, SystemLog } from '../../types';

interface SettingsV5 {
  config?: Record<string, unknown>;
  language?: Language;
  logs?: SystemLog[];
  activeTab?: string;
}

export const NO_INCOGNITO_LOG_ID = 'settings-v6-incognito';
export const NO_BACKUP_LOG_ID = 'settings-v6-backup';

/** What somebody relied on although it never worked. Other removed settings made no promise. */
function notes({ incognitoMode, autoBackup, lastBackupTimestamp }: Record<string, unknown>, language: Language): SystemLog[] {
  const note = (id: string, key: string): SystemLog =>
    ({ id, timestamp: new Date().toLocaleTimeString(), message: translate(key, {}, language), type: 'warning' });
  return [
    ...(incognitoMode === true ? [note(NO_INCOGNITO_LOG_ID, 'settings.removed.incognito')] : []),
    ...(autoBackup === true || Number(lastBackupTimestamp) > 0 ? [note(NO_BACKUP_LOG_ID, 'settings.removed.backup')] : []),
  ];
}

/** Settings persist migration v5 to v6: drops settings that had no effect, and their tabs. */
export function migrateSettingsV5ToV6(persisted: PersistedState): PersistedState {
  const state = persisted as (NonNullable<PersistedState> & SettingsV5) | undefined;
  if (!state?.config) return persisted;
  const { config, language = 'de', logs = [], activeTab } = state;
  const migrated: typeof state = {
    ...state,
    config: Object.fromEntries(Object.entries(config).filter(([key]) => Object.hasOwn(DEFAULT_SETTINGS, key))),
    logs: [...logs, ...notes(config, language)].slice(-50),
    activeTab: SETTINGS_TABS.find((tab) => tab === activeTab) ?? SETTINGS_TABS[0],
  };
  return migrated;
}
