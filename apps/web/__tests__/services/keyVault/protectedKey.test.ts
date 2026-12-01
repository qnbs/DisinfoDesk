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

  it('forgets the key when another tab deletes the database', async () => {
    const tab = openTab();
    const before = await tab.load();
    await openTab().destroy();
    const after = await tab.load();
    expect(after).not.toBe(before);
    await expect(canRead(before, after)).resolves.toBe(false);
  });

  it('does not keep a failed attempt', async () => {
    const tab = openTab();
    vi.spyOn(crypto.subtle, 'generateKey').mockRejectedValueOnce(new Error('no entropy'));
    await expect(tab.load()).rejects.toThrow('no entropy');
    await expect(tab.load()).resolves.toBeInstanceOf(CryptoKey);
  });
});
