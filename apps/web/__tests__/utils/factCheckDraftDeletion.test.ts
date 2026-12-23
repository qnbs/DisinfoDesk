import { beforeEach, describe, expect, it } from 'vitest';
import { RENAMED_ITEMS, STORAGE_PREFIX } from '@/config/storageNames';
import { renameStoredItems } from '@/services/localData';
import { loadClaimDraft, loadFactCheckDraft, saveClaimDraft, saveFactCheckDraft } from '@/utils/factCheckDraft';

describe('drafts of the fact check and "delete all data"', () => {
  beforeEach(() => sessionStorage.clear());

  it('stores both drafts under names that the deletion covers', () => {
    saveFactCheckDraft({ theoryId: 't2', searchQuery: '', notes: 'private note' });
    saveClaimDraft('private claim');
    const names = Object.keys(sessionStorage);
    expect(names).toHaveLength(2);
    expect(names.filter(name => !name.startsWith(STORAGE_PREFIX))).toEqual([]);
  });

  it('also covers a draft from an earlier version and keeps it readable after the update', () => {
    const old = 'disinfodesk_factcheck_draft_v1';
    expect(RENAMED_ITEMS).toHaveProperty(old);
    sessionStorage.setItem(old, JSON.stringify({ theoryId: 't2', searchQuery: '', notes: 'earlier note', savedAt: 1 }));
    renameStoredItems(() => sessionStorage);
    expect(loadFactCheckDraft()?.notes).toBe('earlier note');
    expect(sessionStorage.getItem(old)).toBeNull();
    expect(loadClaimDraft()).toBe('');
  });
});
