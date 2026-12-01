import type { KeyDatabase } from './keyDatabase';

const ALGORITHM = 'AES-GCM';
const USAGES: KeyUsage[] = ['encrypt', 'decrypt'];

type StoredKey = CryptoKey | JsonWebKey;

/** Where a key is stored, and in which shape. */
export interface KeySlot {
  id: string;
  /** The key in a stored record; null if there is none or it cannot be read. */
  read(record: unknown): StoredKey | null;
  write(store: IDBObjectStore, key: StoredKey): void;
  /** Raw key material of an earlier version outside the database. */
  legacy?: { read(): JsonWebKey | null; remove(): void };
}

const isCryptoKey = (key: StoredKey | null): key is CryptoKey => key instanceof CryptoKey;

/** A 256-bit key as JWK. Nothing else can have encrypted a record, and importing it would fail every time. */
function isMaterial(key: StoredKey | null): key is JsonWebKey {
  const { kty, k } = (key ?? {}) as JsonWebKey;
  return kty === 'oct' && typeof k === 'string' && /^[\w-]{43}$/.test(k);
}

async function newKeyMaterial(): Promise<JsonWebKey> {
  const key = await crypto.subtle.generateKey({ name: ALGORITHM, length: 256 }, true, USAGES);
  return crypto.subtle.exportKey('jwk', key);
}

/** Engines that cannot store a CryptoKey keep the raw form; losing the key would lose the data. */
function writeProtected(slot: KeySlot, store: IDBObjectStore, key: CryptoKey, material: JsonWebKey) {
  try {
    slot.write(store, key);
  } catch (error) {
    if ((error as DOMException).name !== 'DataCloneError') throw error;
    slot.write(store, material);
  }
}

/** Stores the key. Null: another tab was faster, so start again with the key that it stored. */
function commit(db: KeyDatabase, slot: KeySlot, key: CryptoKey, material: JsonWebKey): Promise<CryptoKey | null> {
  return db.transact('readwrite', (store, finish) => {
    const request = store.get(slot.id);
    request.onsuccess = () => {
      const current = slot.read(request.result);
      const otherTabWasFaster = isCryptoKey(current) || (isMaterial(current) && current.k !== material.k);
      if (otherTabWasFaster) return finish(null);
      writeProtected(slot, store, key, material);
      finish(key);
    };
  });
}

/**
 * The key of a slot, created if necessary. It cannot be exported by scripts. Keys of earlier versions,
 * which were stored as readable JWK, are replaced by such a key with the same material.
 */
export async function loadOrCreateKey(db: KeyDatabase, slot: KeySlot): Promise<CryptoKey> {
  const stored = slot.read(await db.get(slot.id));
  if (isCryptoKey(stored)) {
    // An earlier start can have ended between storing the key and this.
    slot.legacy?.remove();
    return stored;
  }

  const material = [stored, slot.legacy?.read() ?? null].find(isMaterial) ?? (await newKeyMaterial());
  const key = await crypto.subtle.importKey('jwk', material, { name: ALGORITHM }, false, USAGES);
  const committed = await commit(db, slot, key, material);
  if (!committed) return loadOrCreateKey(db, slot);
  slot.legacy?.remove();
  return committed;
}

/** Concurrent callers share one attempt. A failed attempt is not kept, nor a key whose database is gone. */
export class ProtectedKey {
  private loading: Promise<CryptoKey> | null = null;

  constructor(private readonly db: KeyDatabase, private readonly slot: KeySlot) {
    db.onDisconnect = () => this.forget();
  }

  /** The next use reads the key from the database again. */
  forget(): void {
    this.loading = null;
  }

  load(): Promise<CryptoKey> {
    this.loading ??= loadOrCreateKey(this.db, this.slot).catch((error: unknown) => {
      this.forget();
      throw error;
    });
    return this.loading;
  }

  async destroy(): Promise<void> {
    await this.db.destroy();
    this.forget();
  }
}
