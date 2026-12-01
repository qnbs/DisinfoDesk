import { describe, it, expect } from 'vitest';
import { rootPersistConfig, uiPersistConfig } from '../../store/store';

describe('redux-persist whitelists', () => {
  it('persists settings activeTab in root_settings v6', () => {
    expect(rootPersistConfig.version).toBe(6);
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
});
