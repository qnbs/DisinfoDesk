import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DRAFT_OWNER_KEY, RENAMED_ITEMS, STORAGE_PREFIX } from '@/config/storageNames';
import { renameStoredItems } from '@/services/localData';
import { dropDraftsOfDeletedData, loadClaimDraft, loadFactCheckDraft, saveClaimDraft, saveFactCheckDraft, watchForDeletedData } from '@/utils/factCheckDraft';

describe('drafts of the fact check and "delete all data"', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  const saveBoth = () => {
    saveFactCheckDraft({ theoryId: 't2', searchQuery: '', notes: 'private note' });
    saveClaimDraft('private claim');
  };

  it('keeps the drafts of this tab over a reload', () => {
    saveBoth();
    dropDraftsOfDeletedData();
    expect(loadFactCheckDraft()?.notes).toBe('private note');
    expect(loadClaimDraft()).toBe('private claim');
  });

  it.each([['nothing new was written', null], ['new texts were written', 'another-owner']])(
    'drops the drafts of a suspended tab after another tab deleted everything and %s',
    (_when, owner) => {
      saveBoth();
      localStorage.clear();
      if (owner) localStorage.setItem(`${DRAFT_OWNER_KEY}:${owner}`, '1');
      dropDraftsOfDeletedData();
      expect(Object.keys(sessionStorage)).toEqual([]);
    },
  );

  it('keeps the drafts of two tabs that save for the first time at the same moment', () => {
    saveBoth();
    const first = { ...sessionStorage };
    sessionStorage.clear();
    // The second tab does not see yet what the first one wrote.
    const written = { ...localStorage };
    localStorage.clear();
    saveClaimDraft('claim of the second tab');
    Object.assign(localStorage, written);
    expect(dropDraftsOfDeletedData()).toBe(false);
    sessionStorage.clear();
    Object.assign(sessionStorage, first);
    expect(dropDraftsOfDeletedData()).toBe(false);
    expect(loadClaimDraft()).toBe('private claim');
  });

  it('does not store text of a suspended page again after the deletion', () => {
    saveBoth();
    localStorage.clear();
    saveClaimDraft('private claim, continued');
    dropDraftsOfDeletedData();
    expect(Object.keys(sessionStorage)).toEqual([]);
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it('starts a page from the memory of the browser again only if its data was deleted', () => {
    const reload = vi.fn();
    const comeBack = (persisted: boolean) => window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
    watchForDeletedData(reload);
    saveBoth();
    comeBack(true);
    expect(reload).not.toHaveBeenCalled();
    localStorage.clear();
    comeBack(false);
    expect(reload).not.toHaveBeenCalled();
    comeBack(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(Object.keys(sessionStorage)).toEqual([]);
  });

  it('stores both drafts under names that the deletion covers', () => {
    saveFactCheckDraft({ theoryId: 't2', searchQuery: '', notes: 'private note' });
    saveClaimDraft('private claim');
    const names = Object.keys(sessionStorage);
    expect(names).toHaveLength(3); // with their owner
    expect(names.filter(name => !name.startsWith(STORAGE_PREFIX))).toEqual([]);
  });

  it('also covers a draft from an earlier version and keeps it readable after the update', () => {
    const old = 'disinfodesk_factcheck_draft_v1';
    expect(RENAMED_ITEMS).toHaveProperty(old);
    sessionStorage.setItem(old, JSON.stringify({ theoryId: 't2', searchQuery: '', notes: 'earlier note', savedAt: 1 }));
    renameStoredItems(() => sessionStorage);
    dropDraftsOfDeletedData();
    expect(loadFactCheckDraft()?.notes).toBe('earlier note');
    expect(sessionStorage.getItem(old)).toBeNull();
    expect(loadClaimDraft()).toBe('');
  });
});
