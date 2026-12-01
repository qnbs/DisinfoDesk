// @vitest-environment node
/** Two tabs that create the key at the same time, in an order that is fixed by the test. */
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyDatabase } from '../../../services/keyVault/keyDatabase';
import { ProtectedKey, type KeySlot } from '../../../services/keyVault/protectedKey';

const slot: KeySlot = {
  id: 'key',
  read: (record) => (record as CryptoKey | JsonWebKey | undefined) ?? null,
  write: (store, key) => void store.put(key, 'key'),
};
const openTab = () => new ProtectedKey(new KeyDatabase('test', 'keys'), slot);
const iv = new Uint8Array(12);
const canRead = async (writer: CryptoKey, reader: CryptoKey) => {
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, writer, new Uint8Array([1]));
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, reader, data).then(() => true, () => false);
};

const newMaterial = async () =>
  crypto.subtle.exportKey('jwk', await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']));
const importKey = (jwk: JsonWebKey) => crypto.subtle.importKey('jwk', jwk, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
const store = (work: (keys: IDBObjectStore) => IDBRequest) =>
  new KeyDatabase('test', 'keys').transact<void>('readwrite', (keys) => void work(keys as never));
/** Lets something happen while a call is pending, after the state was read and before it is stored. */
const during = (method: 'importKey', event: () => Promise<unknown>) => {
  const original = crypto.subtle[method].bind(crypto.subtle) as (...args: unknown[]) => Promise<CryptoKey>;
  vi.spyOn(crypto.subtle, method).mockImplementationOnce((async (...args: unknown[]) => {
    const result = await original(...args);
    await event();
    return result;
  }) as never);
};

/** The first tab has created its key and is about to store it when the second tab stores its own. */
async function race() {
  const [first, second] = [openTab(), openTab()];
  const original = crypto.subtle.importKey.bind(crypto.subtle) as (...args: unknown[]) => Promise<CryptoKey>;
  let faster: CryptoKey | undefined;
  vi.spyOn(crypto.subtle, 'importKey').mockImplementationOnce((async (...args: unknown[]) => {
    const key = await original(...args);
    faster = await second.load();
    return key;
  }) as never);
  const slower = await first.load();
  return { slower, faster: faster!, third: await openTab().load() };
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe.each([['that store a CryptoKey', false], ['that cannot store a CryptoKey', true]])('in engines %s', (_label, cannotClone) => {
  beforeEach(() => {
    if (!cannotClone) return;
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, ...rest) {
      if (value instanceof CryptoKey) throw new DOMException('no clone', 'DataCloneError');
      return put.apply(this, [value, ...rest] as never);
    });
  });

  it('the slower tab takes over the key of the faster one', async () => {
    const { slower, faster, third } = await race();
    await expect(canRead(faster, slower)).resolves.toBe(true);
    await expect(canRead(faster, third)).resolves.toBe(true);
    for (const key of [slower, faster, third]) expect(key.extractable).toBe(false);
  });
});

describe('ProtectedKey', () => {
  it('keeps the key as long as the database stays', async () => {
    const tab = openTab();
    expect(await tab.load()).toBe(await tab.load());
  });

  it('knows whether its key is still stored', async () => {
    const tab = openTab();
    const key = await tab.load();
    await expect(tab.isStored(key)).resolves.toBe(true);
    const other = openTab();
    await other.destroy();
    await expect(tab.isStored(key)).resolves.toBe(false);
    // A key that was created afterwards is a different one.
    const replacement = await other.load();
    await expect(tab.isStored(key)).resolves.toBe(false);
    await expect(tab.isStored(replacement)).resolves.toBe(true);
  });

  it('knows its key also where it is stored as readable material', async () => {
    const material = await newMaterial();
    await store((keys) => keys.put(material, 'key'));
    await expect(openTab().isStored(await importKey(material))).resolves.toBe(true);
    await expect(openTab().isStored(await importKey(await newMaterial()))).resolves.toBe(false);
  });

  // A tab replaces the readable key of an earlier version while another tab deletes everything.
  it('does not bring back readable material that was deleted while it was being replaced', async () => {
    const old = await newMaterial();
    await store((keys) => keys.put(old, 'key'));
    const tab = openTab();
    during('importKey', () => openTab().destroy());
    const key = await tab.load();
    await expect(canRead(await importKey(old), key)).resolves.toBe(false);
  });

  it('does not bring back the material of localStorage that was deleted while it was being moved', async () => {
    const old = await newMaterial();
    let item: JsonWebKey | null = old;
    const legacy = { read: () => item, remove: () => void (item = null) };
    const tab = new ProtectedKey(new KeyDatabase('test', 'keys'), { ...slot, legacy });
    during('importKey', async () => void (item = null));
    const key = await tab.load();
    await expect(canRead(await importKey(old), key)).resolves.toBe(false);
  });

  it('removes the material of localStorage only after the key is stored', async () => {
    const old = await newMaterial();
    let item: JsonWebKey | null = old;
    const legacy = { read: () => item, remove: () => void (item = null) };
    const tab = new ProtectedKey(new KeyDatabase('test', 'keys'), { ...slot, legacy });
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, ...args) {
      const request = put.apply(this, args as never);
      this.transaction.abort();
      return request;
    });
    await expect(tab.load()).rejects.toThrow();
    expect(item).toBe(old);
    await expect(canRead(await importKey(old), await tab.load())).resolves.toBe(true);
    expect(item).toBeNull();
  });

  it('does not keep a failed attempt', async () => {
    const tab = openTab();
    vi.spyOn(crypto.subtle, 'generateKey').mockRejectedValueOnce(new Error('no entropy'));
    await expect(tab.load()).rejects.toThrow('no entropy');
    await expect(tab.load()).resolves.toBeInstanceOf(CryptoKey);
  });
});
