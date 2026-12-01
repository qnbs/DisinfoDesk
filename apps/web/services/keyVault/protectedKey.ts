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

/** Scripts cannot export the key from then on. */
const importKey = (jwk: JsonWebKey): Promise<CryptoKey> =>
  crypto.subtle.importKey('jwk', jwk, { name: ALGORITHM }, false, USAGES);

/** Neither can be exported, so one has to read what the other has written. */
async function isSameKey(one: CryptoKey, other: CryptoKey): Promise<boolean> {
  const params = { name: ALGORITHM, iv: crypto.getRandomValues(new Uint8Array(12)) };
  const probe = await crypto.subtle.encrypt(params, one, new Uint8Array(1));
  return crypto.subtle.decrypt(params, other, probe).then(() => true, () => false);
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

interface Material {
  jwk: JsonWebKey;
  /** False if it was deleted after it had been read; storing it would undo the deletion. */
  stillExists(current: StoredKey | null): boolean;
}

async function findMaterial(slot: KeySlot, stored: StoredKey | null): Promise<Material> {
  if (isMaterial(stored)) return { jwk: stored, stillExists: isMaterial };
  const legacy = slot.legacy?.read() ?? null;
  if (isMaterial(legacy)) return { jwk: legacy, stillExists: () => slot.legacy?.read()?.k === legacy.k };
  return { jwk: await newKeyMaterial(), stillExists: () => true };
}

/** Another tab has stored a key, or it has deleted the one that was read. */
const isStale = (current: StoredKey | null, { jwk, stillExists }: Material): boolean =>
  isCryptoKey(current) || (isMaterial(current) && current.k !== jwk.k) || !stillExists(current);

/** Stores the key. False: the stored state has changed since it was read, so start again. */
function commit(db: KeyDatabase, slot: KeySlot, key: CryptoKey, material: Material): Promise<boolean> {
  return db.transact('readwrite', (store, finish) => {
    const request = store.get(slot.id);
    request.onsuccess = () => {
      const stale = isStale(slot.read(request.result), material);
      if (!stale) writeProtected(slot, store, key, material.jwk);
      finish(!stale);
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

  const material = await findMaterial(slot, stored);
  const key = await importKey(material.jwk);
  if (!(await commit(db, slot, key, material))) return loadOrCreateKey(db, slot);
  slot.legacy?.remove();
  return key;
}

/** Concurrent callers share one attempt. A failed attempt is not kept. */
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

  /** False if another tab has deleted or replaced it. What is encrypted with it then could never be read again. */
  async isStored(key: CryptoKey): Promise<boolean> {
    const stored = this.slot.read(await this.db.get(this.slot.id));
    if (isCryptoKey(stored)) return isSameKey(key, stored);
    return isMaterial(stored) && isSameKey(key, await importKey(stored));
  }

  /** Deletes the key, and everything else in its database. */
  async destroy(): Promise<void> {
    await this.db.clear();
    this.forget();
  }
}
