// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CryptoGuard } from '../../../services/db/cryptoGuard';

vi.mock('../../../services/db/compression', () => ({
  compressData: vi.fn(async (data: unknown) => {
    const encoded = new TextEncoder().encode(JSON.stringify(data));
    return encoded.buffer;
  }),
  decompressData: vi.fn(async (buffer: ArrayBuffer) => {
    const text = new TextDecoder().decode(buffer);
    return JSON.parse(text);
  }),
}));

type StoreRecord = Map<string, unknown>;

function createStorageMock() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
  };
}

function createIndexedDBMock() {
  const databases = new Map<string, StoreRecord>();

  const open = vi.fn((name: string) => {
    const store = databases.get(name) ?? new Map<string, unknown>();
    databases.set(name, store);

    const request = {
      result: {
        objectStoreNames: { contains: (n: string) => n === 'keys' },
        createObjectStore: vi.fn(),
        transaction: () => ({
          set oncomplete(handler: () => void) {
            setTimeout(handler);
          },
          objectStore: () => ({
            get: (key: string) => {
              const req = {
                result: store.get(key) ?? null,
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => req.onsuccess?.());
              return req;
            },
            put: (value: unknown, key: string) => {
              store.set(key, value);
              const req = {
                onsuccess: null as (() => void) | null,
                onerror: null as (() => void) | null,
              };
              queueMicrotask(() => req.onsuccess?.());
              return req;
            },
          }),
        }),
      },
      onsuccess: null as (() => void) | null,
      onerror: null as (() => void) | null,
      onupgradeneeded: null as (() => void) | null,
    };

    queueMicrotask(() => {
      request.onupgradeneeded?.({ target: request } as unknown as IDBVersionChangeEvent);
      request.onsuccess?.();
    });

    return request;
  });

  return { open, databases };
}

describe('CryptoGuard', () => {
  let storage: ReturnType<typeof createStorageMock>;

  beforeEach(() => {
    storage = createStorageMock();
    const idb = createIndexedDBMock();
    vi.stubGlobal('window', { crypto: globalThis.crypto });
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('indexedDB', { open: idb.open });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes through non-encrypted records on decrypt', async () => {
    const guard = new CryptoGuard();
    const plain = { id: 'test', value: 42 };
    await expect(guard.decrypt(plain)).resolves.toEqual(plain);
  });

  it('encrypts and decrypts payload round-trip', async () => {
    const guard = new CryptoGuard();
    const payload = { secret: 'vault-data', nested: { n: 1 } };

    const encrypted = await guard.encrypt(payload);
    expect(encrypted.isEncrypted).toBe(true);
    expect(encrypted.cipher).toBeTruthy();
    expect(encrypted.iv).toBeTruthy();

    const restored = await guard.decrypt(encrypted as unknown as Record<string, unknown>);
    expect(restored).toEqual(payload);
  });
});
