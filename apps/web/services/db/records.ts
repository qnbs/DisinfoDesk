import type { StoreName, StoredEncryptedData } from './types';

/** In-line key of each object store, as created in the schema upgrade. */
const keyPath = (storeName: StoreName): 'id' | 'key' => (storeName === 'app_state' ? 'key' : 'id');

/** Fields IndexedDB indexes. They stay readable; everything else is only in `cipher`. */
const INDEXED_FIELDS = ['timestamp', 'expiresAt', 'refCount'] as const;

export function keyOf(storeName: StoreName, data: unknown): string {
  const key = String((data as Record<string, unknown>)[keyPath(storeName)] ?? '');
  if (!key) throw new Error(`Cannot store a record without "${keyPath(storeName)}" in ${storeName}`);
  return key;
}

/**
 * The encrypted payload alone has no key, and object stores with a key path reject such
 * records. Keep the key and the indexed fields next to the cipher text.
 */
export function toStoredRecord(
  storeName: StoreName,
  data: Record<string, unknown>,
  encrypted: StoredEncryptedData,
): Record<string, unknown> {
  const key = keyOf(storeName, data);
  const plain = INDEXED_FIELDS.filter((field) => data[field] !== undefined).map((field) => [field, data[field]]);
  return { ...encrypted, ...Object.fromEntries(plain), [keyPath(storeName)]: key };
}

export function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
