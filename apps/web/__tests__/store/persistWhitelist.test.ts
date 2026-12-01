import { describe, it, expect } from 'vitest';
import { rootPersistConfig, uiPersistConfig } from '../../store/store';

describe('redux-persist whitelists', () => {
  it('persists settings activeTab in root_settings v4', () => {
    expect(rootPersistConfig.version).toBe(4);
    expect(rootPersistConfig.whitelist).toContain('activeTab');
    expect(rootPersistConfig.whitelist).toEqual(
      expect.arrayContaining(['config', 'language', 'logs', 'activeTab'])
    );
  });

  it('persists ui activeFileId in ui_state v2', () => {
    expect(uiPersistConfig.version).toBe(2);
    expect(uiPersistConfig.whitelist).toContain('activeFileId');
    expect(uiPersistConfig.whitelist).toEqual(
      expect.arrayContaining(['chat', 'theoryDetails', 'activeFileId'])
    );
  });
});
