// @vitest-environment node
/** The vault of the API keys against a specification-compliant IndexedDB. */
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Vault = typeof import('../../../services/secureApiKeyService').secureApiKeyService;

/** A fresh module has its own connection and key: the equivalent of another tab. */
async function openTab(): Promise<Vault> {
  vi.resetModules();
  return (await import('../../../services/secureApiKeyService')).secureApiKeyService;
}

const inStore = <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('DisinfoDesk_KeyVault', 1);
    open.onupgradeneeded = () => void open.result.createObjectStore('secure_secrets', { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('secure_secrets', mode);
      const request = work(tx.objectStore('secure_secrets') as never);
      tx.oncomplete = () => {
        open.result.close();
        resolve(request.result);
      };
    };
  });
const record = async (id: string) => ((await inStore('readonly', (store) => store.get(id) as never)) as { value: unknown } | undefined)?.value;
const put = (id: string, value: unknown) => inStore('readwrite', (store) => store.put({ id, value }) as never);
const WRAP = 'gemini_wrap_key_jwk';

/** What version 2.0 stored: the key as readable JSON, and a hash of it. */
async function storeLikeVersion2(secret: string) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const iv = new Uint8Array(12).fill(7);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(secret));
  await put(WRAP, JSON.stringify(await crypto.subtle.exportKey('jwk', key)));
  await put('keyvault_integrity_hash', 'abc');
  await put('gemini_api_key', JSON.stringify({ iv: [...iv], data: [...new Uint8Array(data)] }));
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('storing API keys', () => {
  it('keeps them across sessions, per provider', async () => {
    const vault = await openTab();
    await vault.setApiKey('  gemini-secret ');
    await vault.setProviderKey('xai', 'xai-secret');
    const next = await openTab();
    await expect(next.getApiKey()).resolves.toBe('gemini-secret');
    await expect(next.getProviderKey('xai')).resolves.toBe('xai-secret');
    await expect(next.getProviderKey('anthropic')).resolves.toBeNull();
    await expect(next.hasApiKey()).resolves.toBe(true);
    await expect(next.hasProviderKey('anthropic')).resolves.toBe(false);
  });

  it('stores neither a secret nor key material in readable form', async () => {
    await (await openTab()).setApiKey('gemini-secret');
    expect(String(await record('gemini_api_key'))).not.toContain('gemini-secret');
    const key = (await record(WRAP)) as CryptoKey;
    expect(key).toBeInstanceOf(CryptoKey);
    await expect(crypto.subtle.exportKey('jwk', key)).rejects.toThrow();
  });

  it('replaces and deletes single keys', async () => {
    const vault = await openTab();
    await vault.setProviderKey('xai', 'one');
    await vault.setProviderKey('xai', 'two');
    await vault.setProviderKey('anthropic', 'other');
    await vault.clearProviderKey('xai');
    await vault.clearApiKey();
    await expect(vault.getProviderKey('xai')).resolves.toBeNull();
    await expect(vault.getProviderKey('anthropic')).resolves.toBe('other');
  });

  it.each(['openai', '__proto__', 'constructor', ''])('refuses the unknown provider "%s"', async (provider) => {
    const vault = await openTab();
    await expect(vault.setProviderKey(provider, 'x')).rejects.toThrow('Unknown provider');
    await expect(vault.getProviderKey(provider)).resolves.toBeNull();
    await expect(vault.clearProviderKey(provider)).resolves.toBeUndefined();
  });

  it('refuses an empty key', async () => {
    await expect((await openTab()).setApiKey('   ')).rejects.toThrow('EMPTY_API_KEY');
  });
});

describe('data of earlier versions', () => {
  it('reads the keys, replaces the readable encryption key and removes the hash', async () => {
    await storeLikeVersion2('old-secret');
    await expect((await openTab()).getApiKey()).resolves.toBe('old-secret');
    expect(await record(WRAP)).toBeInstanceOf(CryptoKey);
    expect(await record('keyvault_integrity_hash')).toBeUndefined();
    await expect((await openTab()).getApiKey()).resolves.toBe('old-secret');
  });

  it('survives two tabs that update at the same time', async () => {
    await storeLikeVersion2('old-secret');
    const [first, second] = [await openTab(), await openTab()];
    await expect(Promise.all([first.getApiKey(), second.getApiKey()])).resolves.toEqual(['old-secret', 'old-secret']);
  });

  it.each(['{}', '{"kty":"RSA"}', '{"kty":"oct"}', '{"kty":"oct","k":"AA"}', '[]', '"x"'])('treats the unusable encryption key %s as missing', async (value) => {
    await put(WRAP, value);
    const vault = await openTab();
    await vault.setApiKey('new-secret');
    await expect((await openTab()).getApiKey()).resolves.toBe('new-secret');
  });

  it('treats an unreadable encryption key as missing, so that a new API key can be entered', async () => {
    await put(WRAP, '{broken');
    await put('gemini_api_key', JSON.stringify({ iv: [1], data: [2] }));
    const vault = await openTab();
    await expect(vault.getApiKey()).resolves.toBeNull();
    await vault.setApiKey('new-secret');
    await expect((await openTab()).getApiKey()).resolves.toBe('new-secret');
  });

  it.each(['{broken', '{}', 'null', '{"iv":[1,2],"data":[3]}'])('treats the unreadable secret %s as missing', async (value) => {
    const vault = await openTab();
    await vault.setProviderKey('xai', 'fine');
    await put('gemini_api_key', value);
    await expect(vault.getApiKey()).resolves.toBeNull();
    await expect(vault.getProviderKey('xai')).resolves.toBe('fine');
  });
});

describe('concurrency', () => {
  it('two tabs that start at the same time agree on one key', async () => {
    const [first, second] = [await openTab(), await openTab()];
    await Promise.all([first.setProviderKey('xai', 'one'), second.setProviderKey('anthropic', 'two')]);
    const third = await openTab();
    await expect(third.getProviderKey('xai')).resolves.toBe('one');
    await expect(third.getProviderKey('anthropic')).resolves.toBe('two');
  });

  it('parallel calls in one tab create one key and one connection', async () => {
    const open = vi.spyOn(indexedDB, 'open');
    const generate = vi.spyOn(crypto.subtle, 'generateKey');
    const vault = await openTab();
    await Promise.all(['gemini', 'xai', 'anthropic'].map((provider) => vault.setProviderKey(provider, provider)));
    expect(open).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('gives way to another tab that deletes the database, and reconnects afterwards', async () => {
    const vault = await openTab();
    await vault.setApiKey('secret');
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase('DisinfoDesk_KeyVault');
      request.onsuccess = () => resolve();
      request.onblocked = () => reject(new Error('blocked'));
    });
    await expect(vault.getApiKey()).resolves.toBeNull();
    // Saved with the key of the deleted database, it could never be read again.
    await vault.setProviderKey('xai', 'after');
    await expect((await openTab()).getProviderKey('xai')).resolves.toBe('after');
  });

  it('reads what another tab saved after it had deleted everything', async () => {
    const [first, second] = [await openTab(), await openTab()];
    await first.setApiKey('before');
    await second.destroy();
    await second.setApiKey('after');
    await expect(first.getApiKey()).resolves.toBe('after');
  });

  it('does not save with a key that was deleted between encrypting and writing', async () => {
    const [first, second] = [await openTab(), await openTab()];
    await first.setApiKey('before');
    const original = crypto.subtle.encrypt.bind(crypto.subtle);
    vi.spyOn(crypto.subtle, 'encrypt').mockImplementationOnce(async (...args) => {
      const data = await original(...args);
      await second.destroy();
      return data;
    });
    await first.setProviderKey('xai', 'after');
    await expect((await openTab()).getProviderKey('xai')).resolves.toBe('after');
  });
});

describe('failures', () => {
  it('does not keep a failed start', async () => {
    const vault = await openTab();
    vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      const request = { error: new Error('denied') } as unknown as IDBOpenDBRequest;
      queueMicrotask(() => request.onerror?.(new Event('error')));
      return request;
    });
    await expect(vault.setApiKey('secret')).rejects.toThrow('denied');
    await vault.setApiKey('secret');
    await expect(vault.getApiKey()).resolves.toBe('secret');
  });

  it('reports a write that was aborted', async () => {
    const vault = await openTab();
    await vault.setApiKey('first');
    const original = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, ...args) {
      const request = original.apply(this, args as never);
      this.transaction.abort();
      return request;
    });
    await expect(vault.setApiKey('second')).rejects.toThrow();
    await expect(vault.getApiKey()).resolves.toBe('first');
  });

  it('keeps working in engines that cannot store a CryptoKey', async () => {
    const original = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, ...rest) {
      if ((value as { value?: unknown }).value instanceof CryptoKey) throw new DOMException('no clone', 'DataCloneError');
      return original.apply(this, [value, ...rest] as never);
    });
    await (await openTab()).setApiKey('secret');
    await expect((await openTab()).getApiKey()).resolves.toBe('secret');
    expect(await record(WRAP)).toContain('"kty"');

    vi.stubGlobal('indexedDB', new IDBFactory());
    const [first, second] = [await openTab(), await openTab()];
    await Promise.all([first.setProviderKey('xai', 'one'), second.setProviderKey('anthropic', 'two')]);
    const third = await openTab();
    await expect(Promise.all([third.getProviderKey('xai'), third.getProviderKey('anthropic')])).resolves.toEqual(['one', 'two']);
  });
});

describe('deletion', () => {
  it('removes the database and allows a new start', async () => {
    const vault = await openTab();
    await vault.setApiKey('secret');
    await vault.destroy();
    expect((await indexedDB.databases()).map(({ name }) => name)).not.toContain('DisinfoDesk_KeyVault');
    await expect(vault.getApiKey()).resolves.toBeNull();
    await vault.setApiKey('again');
    await expect(vault.getApiKey()).resolves.toBe('again');
  });

  it('empties the database, but reports no success, if a tab with an old version blocks its removal', async () => {
    const vault = await openTab();
    await vault.setApiKey('secret');
    // Never closed, and deaf to versionchange.
    const oldTab = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('DisinfoDesk_KeyVault', 1);
      request.onsuccess = () => resolve(request.result);
    });
    await expect(vault.destroy()).rejects.toThrow('KEY_DATABASE_IN_USE');
    const left = await new Promise((resolve) => {
      const request = oldTab.transaction('secure_secrets').objectStore('secure_secrets').count();
      request.onsuccess = () => resolve(request.result);
    });
    expect(left).toBe(0);
  });

  it('succeeds if the old tab gives way a moment later', async () => {
    const vault = await openTab();
    await vault.setApiKey('secret');
    const oldTab = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('DisinfoDesk_KeyVault', 1);
      request.onsuccess = () => resolve(request.result);
    });
    setTimeout(() => oldTab.close(), 300);
    await expect(vault.destroy()).resolves.toBeUndefined();
    expect((await indexedDB.databases()).map(({ name }) => name)).not.toContain('DisinfoDesk_KeyVault');
  });
});
