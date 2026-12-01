// @vitest-environment node
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CryptoGuard } from '../../../services/db/cryptoGuard';

const items = new Map<string, string>();
const material = async () => {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  return crypto.subtle.exportKey('jwk', key);
};
const withStore = <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((resolve) => {
    const open = indexedDB.open('DisinfoDesk_CryptoKeys', 1);
    open.onupgradeneeded = () => void open.result.createObjectStore('keys');
    open.onsuccess = () => {
      const tx = open.result.transaction('keys', mode);
      const request = work(tx.objectStore('keys'));
      tx.oncomplete = () => {
        open.result.close();
        resolve(request.result);
      };
    };
  });
const storedKey = () => withStore('readonly', (store) => store.get('master_encryption_key'));
const reads = async (guard: CryptoGuard, record: unknown) => guard.decrypt(record as Record<string, unknown>);

beforeEach(() => {
  items.clear();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => items.get(name) ?? null,
    setItem: (name: string, value: string) => items.set(name, value),
    removeItem: (name: string) => items.delete(name),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CryptoGuard', () => {
  it('passes through records that are not encrypted', async () => {
    await expect(reads(new CryptoGuard(), { id: 'test', value: 42 })).resolves.toEqual({ id: 'test', value: 42 });
  });

  it('reads in a new session what an earlier one wrote', async () => {
    const payload = { secret: 'vault-data', nested: { n: 1 } };
    const record = await new CryptoGuard().encrypt(payload);
    expect(record.isEncrypted).toBe(true);
    await expect(reads(new CryptoGuard(), record)).resolves.toEqual(payload);
  });

  it('stores a key that cannot be exported', async () => {
    await new CryptoGuard().init();
    const key = (await storedKey()) as CryptoKey;
    expect(key).toBeInstanceOf(CryptoKey);
    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey('jwk', key)).rejects.toThrow();
  });

  it('replaces the readable key of an earlier version and still reads its records', async () => {
    const jwk = await material();
    const old = await crypto.subtle.importKey('jwk', jwk, 'AES-GCM', false, ['encrypt']);
    const iv = new Uint8Array(12);
    const plain = new Blob([JSON.stringify({ kept: true })]).stream().pipeThrough(new CompressionStream('gzip'));
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, old, await new Response(plain).arrayBuffer());
    await withStore('readwrite', (store) => store.put(jwk, 'master_encryption_key'));

    const record = { iv: iv.buffer, cipher, isEncrypted: true };
    await expect(reads(new CryptoGuard(), record)).resolves.toEqual({ kept: true });
    expect(await storedKey()).toBeInstanceOf(CryptoKey);
    await expect(reads(new CryptoGuard(), record)).resolves.toEqual({ kept: true });
  });

  it('moves a key out of localStorage and removes it there only afterwards', async () => {
    items.set('disinfoDesk_masterKey', btoa(JSON.stringify(await material())));
    await new CryptoGuard().init();
    expect(await storedKey()).toBeInstanceOf(CryptoKey);
    expect(items.has('disinfoDesk_masterKey')).toBe(false);
  });

  it('removes the key in localStorage even if an earlier start stopped before that', async () => {
    await new CryptoGuard().init();
    items.set('disinfoDesk_masterKey', btoa(JSON.stringify(await material())));
    await new CryptoGuard().init();
    expect(items.has('disinfoDesk_masterKey')).toBe(false);
  });

  it.each(['not base64 %', btoa('{}'), btoa('null'), btoa('{"kty":"oct","k":"AA"}'), btoa('[1]')])('ignores the unusable key %s in localStorage', async (value) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    items.set('disinfoDesk_masterKey', value);
    await new CryptoGuard().init();
    expect(await storedKey()).toBeInstanceOf(CryptoKey);
  });

  it('deletes a key in localStorage as well, so that it cannot come back', async () => {
    items.set('disinfoDesk_masterKey', btoa(JSON.stringify(await material())));
    await new CryptoGuard().destroyKey();
    expect(items.has('disinfoDesk_masterKey')).toBe(false);
  });

  it.each([['refused', () => { throw new DOMException('blocked', 'SecurityError'); }]])('works if localStorage is %s', async (_label, refuse) => {
    vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
    const guard = new CryptoGuard();
    const record = await guard.encrypt({ a: 1 });
    await expect(reads(new CryptoGuard(), record)).resolves.toEqual({ a: 1 });
    await expect(guard.destroyKey()).resolves.toBeUndefined();
  });

  it('reports a key in localStorage that cannot be removed, and deletes the other one nevertheless', async () => {
    await new CryptoGuard().init();
    items.set('disinfoDesk_masterKey', btoa('{}'));
    vi.stubGlobal('localStorage', { getItem: (name: string) => items.get(name) ?? null, removeItem: () => { throw new Error('refused'); } });
    await expect(new CryptoGuard().destroyKey()).rejects.toThrow('refused');
    expect(await storedKey()).toBeUndefined();
  });

  it.each([
    ['deleted', async (other: CryptoGuard) => other.destroyKey()],
    ['deleted and replaced', async (other: CryptoGuard) => { await other.destroyKey(); await other.encrypt({ b: 1 }); }],
  ])('does not encrypt with a key that another tab has %s in the meantime', async (_what, event) => {
    const guard = new CryptoGuard();
    await guard.encrypt({ a: 1 });
    const original = crypto.subtle.encrypt.bind(crypto.subtle);
    vi.spyOn(crypto.subtle, 'encrypt').mockImplementationOnce(async (...args) => {
      const data = await original(...args);
      await event(new CryptoGuard());
      return data;
    });
    await expect(guard.encrypt({ a: 2 })).rejects.toThrow('VAULT_CLEARED');
  });

  it('cannot read records after the key was deleted', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const guard = new CryptoGuard();
    const record = await guard.encrypt({ a: 1 });
    await guard.destroyKey();
    await expect(reads(guard, record)).rejects.toThrow('Decryption Failed');
  });
});
