/**
 * Browsers may delete stored data when space runs low, unless the user or the browser allows permanent storage.
 * Firefox asks the user, so the app asks only once by itself, right after something was saved; Settings can ask again.
 */
import { STORAGE_PREFIX } from '../config/storageNames';

export type StorageState = 'persistent' | 'temporary' | 'unsupported';

const ASKED = `${STORAGE_PREFIX}persistent-storage-asked`;

const manager = (): StorageManager | undefined =>
  typeof navigator !== 'undefined' && typeof navigator.storage?.persist === 'function' ? navigator.storage : undefined;

async function stateAfter(ask: (storage: StorageManager) => Promise<boolean>): Promise<StorageState> {
  const storage = manager();
  if (!storage) return 'unsupported';
  return await ask(storage).catch(() => false) ? 'persistent' : 'temporary';
}

export const storageState = (): Promise<StorageState> => stateAfter((storage) => storage.persisted());

export const requestPersistentStorage = (): Promise<StorageState> => stateAfter((storage) => storage.persist());

/** Never disturbs the saving that it follows. */
export async function askOnceAfterSaving(): Promise<void> {
  try {
    if (localStorage.getItem(ASKED)) return;
    localStorage.setItem(ASKED, '1');
  } catch {
    return; // Without this memory the browser would ask after every save.
  }
  if (await storageState() === 'temporary') await requestPersistentStorage();
}
