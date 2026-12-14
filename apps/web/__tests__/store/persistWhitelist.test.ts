import { describe, it, expect, afterEach } from 'vitest';
import { LANGUAGE_PREFERENCE_KEY } from '../../config/storageNames';
import { reconcileLanguageTransform, rootPersistConfig, uiPersistConfig, satirePersistConfig } from '../../store/store';

describe('redux-persist whitelists', () => {
  it('persists settings activeTab in root_settings v8', () => {
    expect(rootPersistConfig.version).toBe(8);
    expect(rootPersistConfig.whitelist).toContain('activeTab');
    expect(rootPersistConfig.whitelist).toEqual(
      expect.arrayContaining(['config', 'language', 'logs', 'activeTab'])
    );
  });

  it('persists ui activeFileId in ui_state v3', () => {
    expect(uiPersistConfig.version).toBe(3);
    expect(uiPersistConfig.whitelist).toContain('activeFileId');
    expect(uiPersistConfig.whitelist).toEqual(
      expect.arrayContaining(['chat', 'activeFileId'])
    );
  });

  it('drops the tabs of the old detail page, and keeps the chat', async () => {
    const stored = { _persist: { version: 2, rehydrated: true }, chat: { input: 'x' }, activeFileId: 't1', theoryDetails: { t1: { activeTab: 'TIMELINE' } } };
    const migrated = await uiPersistConfig.migrate(stored as never, 3);
    expect(migrated).toMatchObject({ chat: { input: 'x' }, activeFileId: 't1' });
    expect(migrated).not.toHaveProperty('theoryDetails');
  });

  it('persists satire data, format, and params in satire_data v2', () => {
    expect(satirePersistConfig.version).toBe(2);
    expect(satirePersistConfig.whitelist).toEqual(
      expect.arrayContaining(['data', 'format', 'params'])
    );
  });

  it('migrates legacy v1 satire state safely without losing data', async () => {
    const legacy = { _persist: { version: 1, rehydrated: true }, data: { title: 'Legacy', content: 'Old text' } };
    const migrated = await satirePersistConfig.migrate(legacy as never, 2);
    expect(migrated).toMatchObject({
      data: { title: 'Legacy', content: 'Old text' },
      format: null,
      params: null,
    });
  });

  it('preserves valid FORUM and ARTICLE formats and params through migration and sanitizes invalid formats', async () => {
    const forumState = {
      _persist: { version: 1, rehydrated: true },
      data: { title: 'Thread', content: 'Post' },
      format: 'FORUM',
      params: { subject: 'SOCKS', archetype: 'BIO', paranoia: 88, format: 'FORUM' },
    };
    const migratedForum = await satirePersistConfig.migrate(forumState as never, 2);
    expect(migratedForum).toMatchObject({
      format: 'FORUM',
      params: { subject: 'SOCKS', archetype: 'BIO', paranoia: 88, format: 'FORUM' },
    });

    const corrupt = {
      _persist: { version: 1, rehydrated: true },
      data: { title: 'Corrupt', content: 'Body' },
      format: 'INVALID',
      params: 'not-an-object',
    };
    const migratedCorrupt = await satirePersistConfig.migrate(corrupt as never, 2);
    expect(migratedCorrupt).toMatchObject({ format: null, params: null });
  });

  describe('reconcileLanguageTransform (#225)', () => {
    const originalLanguages = Object.getOwnPropertyDescriptor(window.navigator, 'languages');
    const originalLanguage = Object.getOwnPropertyDescriptor(window.navigator, 'language');

    afterEach(() => {
      localStorage.removeItem(LANGUAGE_PREFERENCE_KEY);
      if (originalLanguages) Object.defineProperty(window.navigator, 'languages', originalLanguages);
      if (originalLanguage) Object.defineProperty(window.navigator, 'language', originalLanguage);
    });

    it('reconciles stale persisted German to English on an English browser without an explicit preference', () => {
      Object.defineProperty(window.navigator, 'languages', { value: ['en-US'], configurable: true });
      Object.defineProperty(window.navigator, 'language', { value: 'en-US', configurable: true });

      const rehydrated = reconcileLanguageTransform.out('de', 'language', {});
      expect(rehydrated).toBe('en');
      expect(localStorage.getItem(LANGUAGE_PREFERENCE_KEY)).toBeNull();
    });

    it('preserves an explicit stored preference over browser locale during rehydration', () => {
      Object.defineProperty(window.navigator, 'languages', { value: ['en-US'], configurable: true });
      Object.defineProperty(window.navigator, 'language', { value: 'en-US', configurable: true });
      localStorage.setItem(LANGUAGE_PREFERENCE_KEY, 'de');

      const rehydrated = reconcileLanguageTransform.out('en', 'language', {});
      expect(rehydrated).toBe('de');
    });
  });
});
