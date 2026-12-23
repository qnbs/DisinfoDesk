/**
 * Everything the app stores outside the vault database: renaming after an update, and deletion.
 * The origin can be shared with other projects, so only entries that are certainly ours are touched.
 */
import { CACHED_MODELS, RENAMED_ITEMS, SHARED_CACHES, SHARED_ERROR_LOG, STORAGE_PREFIX } from '../config/storageNames';
import { dbService } from './dbService';
import { secureApiKeyService } from './secureApiKeyService';

const appUrl = () => new URL(import.meta.env.BASE_URL, window.location.href).href;

/** The app has one page with hash routes. Anything else below its address can belong to another project. */
const isOwnPage = (url: unknown): boolean =>
  typeof url === 'string' && [appUrl(), `${appUrl()}index.html`].includes(url.split(/[?#]/)[0]);

const isOwnAsset = (url: string): boolean =>
  [`${appUrl()}icons/`, `${appUrl()}assets/`, ...CACHED_MODELS].some((address) => url.startsWith(address));

/** Removes our entries from an error log that earlier versions wrote under a general name. */
function removeErrorLog(storage: Storage) {
  try {
    const entries = JSON.parse(storage.getItem(SHARED_ERROR_LOG) ?? '[]') as ({ url?: unknown } | null)[];
    const foreign = entries.filter((entry) => !isOwnPage(entry?.url));
    if (foreign.length === entries.length) return;
    if (foreign.length > 0) storage.setItem(SHARED_ERROR_LOG, JSON.stringify(foreign));
    else storage.removeItem(SHARED_ERROR_LOG);
  } catch {
    // Not our format: leave it alone.
  }
}

/** Runs once at the start of the app. Never fails: storage can be unavailable. */
export function renameStoredItems(storage: () => Storage = () => localStorage): void {
  try {
    const items = storage();
    for (const [from, to] of Object.entries(RENAMED_ITEMS)) {
      const value = items.getItem(from);
      if (value !== null && items.getItem(to) === null) items.setItem(to, value);
      items.removeItem(from);
    }
    removeErrorLog(items);
  } catch {
    // Without storage there is nothing to rename.
  }
}

function clearItems(storage: Storage) {
  const ours = Object.keys(storage).filter((name) => name.startsWith(STORAGE_PREFIX) || Object.hasOwn(RENAMED_ITEMS, name));
  for (const name of ours) storage.removeItem(name);
}

/** Every tab has its own session storage, so each one has to clear it itself. Never fails. */
export function clearTabItems(): void {
  try {
    clearItems(sessionStorage);
  } catch {
    // Blocked storage holds nothing.
  }
}

async function clearSharedCache(name: string) {
  const cache = await caches.open(name);
  const requests = await cache.keys();
  const ours = requests.filter(({ url }) => isOwnAsset(url));
  await Promise.all(ours.map((request) => cache.delete(request)));
}

/** Workbox puts the scope of the service worker into the names of its precaches. */
const isOwnCache = (name: string) => name.startsWith('disinfodesk-') || name.endsWith(appUrl());

async function clearCaches() {
  if (!('caches' in globalThis)) return;
  const names = await caches.keys();
  const shared = names.filter((name) => SHARED_CACHES.includes(name));
  await Promise.all([...names.filter(isOwnCache).map((name) => caches.delete(name)), ...shared.map(clearSharedCache)]);
}

const STEPS: Record<string, () => unknown> = {
  apiKeys: () => secureApiKeyService.destroy(),
  encryptionKey: () => dbService.destroyKey(),
  settings: () => {
    clearItems(localStorage);
    clearItems(sessionStorage);
    removeErrorLog(localStorage);
  },
  cache: clearCaches,
};

/**
 * Deletes everything. The vault comes first: if that fails, nothing has been deleted and the error is
 * passed on. Returns the parts after it that could not be deleted.
 */
export async function deleteAllData(): Promise<string[]> {
  await dbService.clearAll();
  const steps = Object.entries(STEPS);
  const results = await Promise.allSettled(steps.map(async ([, step]) => step()));
  return steps.filter((_, index) => results[index].status === 'rejected').map(([name]) => name);
}
