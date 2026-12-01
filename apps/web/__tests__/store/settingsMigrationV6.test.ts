import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../config/system';
import de from '../../locales/de/settings.json';
import en from '../../locales/en/settings.json';
import { migrateSettingsV5ToV6, NO_BACKUP_LOG_ID, NO_INCOGNITO_LOG_ID } from '../../store/migrations/settingsV6';

const REMOVED = {
  safetyLevel: 'standard', maxOutputTokens: 2048, topK: 40, enableGrounding: false, accentColor: 'cyan', uiDensity: 'compact',
  cacheStrategy: 'balanced', incognitoMode: false, autoArchive: true, telemetryEnabled: false, autoBackup: false,
  backupInterval: 24, backupLocation: 'local', lastBackupTimestamp: 0, debugMode: false,
};
const migrate = (config: object = {}, rest: object = {}) =>
  migrateSettingsV5ToV6({
    _persist: { version: 5, rehydrated: true }, language: 'en', logs: [], activeTab: 'GENERAL',
    config: { ...DEFAULT_SETTINGS, ...REMOVED, ...config }, ...rest,
  } as never) as unknown as { config: object; logs: { id: string; message: string; type: string }[]; activeTab: string };

describe('settings migration v5 to v6', () => {
  it('drops settings without effect and keeps all others', () => {
    const kept = { ...DEFAULT_SETTINGS, fontSize: 'large', autoClearCache: true, hasAgeConsent: true, acceptedPrivacyVersion: 'x', ollamaEndpoint: 'http://host' };
    expect(migrate(kept).config).toEqual(kept);
  });

  it('says nothing if nobody relied on them', () => {
    expect(migrate().logs).toEqual([]);
    expect(migrate({ safetyLevel: 'strict', cacheStrategy: 'minimal', telemetryEnabled: true }).logs).toEqual([]);
  });

  it.each([
    ['incognito', { incognitoMode: true }, NO_INCOGNITO_LOG_ID],
    ['backup', { autoBackup: true }, NO_BACKUP_LOG_ID],
    ['backup', { lastBackupTimestamp: 1_780_000_000_000 }, NO_BACKUP_LOG_ID],
  ] as const)('says that %s never worked to those who used it', (key, config, id) => {
    for (const [language, texts] of [['de', de], ['en', en]] as const) {
      expect(migrate(config, { language }).logs).toEqual([expect.objectContaining({ id, message: texts.removed[key], type: 'warning' })]);
    }
  });

  it('keeps the log, and at most 50 entries of it', () => {
    const logs = Array.from({ length: 50 }, (_, i) => ({ id: String(i) }));
    const result = migrate({ incognitoMode: true }, { logs }).logs;
    expect(result).toHaveLength(50);
    expect(result[0].id).toBe('1');
    expect(result[49].id).toBe(NO_INCOGNITO_LOG_ID);
  });

  it.each([['PRIVACY', 'PRIVACY'], ['BACKUP', 'GENERAL'], ['ADVANCED', 'GENERAL'], ['PERFORMANCE', 'GENERAL'], [undefined, 'GENERAL']])('opens for the stored tab %s the tab %s', (activeTab, expected) => {
    expect(migrate({}, { activeTab }).activeTab).toBe(expected);
  });

  it.each([undefined, { _persist: { version: 5, rehydrated: true } }])('accepts an empty state (%s)', (state) => {
    expect(migrateSettingsV5ToV6(state as never)).toBe(state);
  });
});
