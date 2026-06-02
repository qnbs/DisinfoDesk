// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CryptoGuard } from '../../../services/db/cryptoGuard';
import { DatabaseServiceCore } from '../../../services/db/databaseServiceCore';
import type { StoreName } from '../../../services/db/types';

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

class MockBroadcastChannel {
  onmessage: ((event: MessageEvent) => void) | null = null;
  postMessage = vi.fn();
  close = vi.fn();
}

function createVaultIndexedDBMock() {
  const stores = new Map<string, Map<string, unknown>>();

  const ensureStore = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    return stores.get(name)!;
  };

  const makeRequest = <T>(result: T) => {
    const req = {
      result,
      onsuccess: null as (() => void) | null,
      onerror: null as (() => void) | null,
    };
    queueMicrotask(() => req.onsuccess?.());
    return req;
  };

  const buildObjectStore = (storeName: string) => {
    const data = ensureStore(storeName);
    const indexApi = {
      openCursor: (_range?: IDBKeyRange | null, _direction?: IDBCursorDirection) => {
        const entries = [...data.entries()];
        let index = 0;
        const req = {
          result: null as IDBCursorWithValue | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };

        const step = () => {
          if (index < entries.length) {
            const [key, value] = entries[index];
            req.result = {
              key,
              value,
              continue: () => {
                index += 1;
                queueMicrotask(step);
              },
              delete: () => {
                data.delete(String(key));
                queueMicrotask(step);
              },
            } as unknown as IDBCursorWithValue;
          } else {
            req.result = null;
          }
          req.onsuccess?.();
        };

        queueMicrotask(step);
        return req;
      },
    };

    return {
      get: (key: string) => makeRequest(data.get(key)),
      put: (value: Record<string, unknown>) => {
        const id = String(value.id ?? value.key);
        data.set(id, value);
        return makeRequest(undefined);
      },
      delete: (key: string) => {
        data.delete(key);
        return makeRequest(undefined);
      },
      count: () => makeRequest(data.size),
      clear: () => {
        data.clear();
        return makeRequest(undefined);
      },
      indexNames: {
        contains: (name: string) => ['timestamp', 'timestamp_id', 'expiresAt'].includes(name),
      },
      index: (_name: string) => indexApi,
      openCursor: (_range?: IDBKeyRange | null, _direction?: IDBCursorDirection) =>
        indexApi.openCursor(_range, _direction),
    };
  };

  const open = vi.fn((_name: string, _version?: number) => {
    const db = {
      objectStoreNames: Array.from(stores.keys()),
      createObjectStore: (name: string) => {
        ensureStore(name);
        return { createIndex: vi.fn() };
      },
      transaction: (_names: string[], _mode: IDBTransactionMode) => {
        const tx = {
          objectStore: (name: string) => buildObjectStore(name),
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          error: null as DOMException | null,
        };

        Object.defineProperty(tx, 'oncomplete', {
          set(handler: (() => void) | null) {
            if (handler) queueMicrotask(handler);
          },
        });

        return tx;
      },
    };

    (db.objectStoreNames as unknown as { contains: (n: string) => boolean }).contains = (n: string) =>
      stores.has(n);

    const request = {
      result: db as unknown as IDBDatabase,
      onsuccess: null as (() => void) | null,
      onerror: null as (() => void) | null,
      onupgradeneeded: null as ((event: IDBVersionChangeEvent) => void) | null,
    };

    queueMicrotask(() => {
      request.onupgradeneeded?.({ target: request, oldVersion: 0 } as IDBVersionChangeEvent);
      (['analyses', 'media_analyses', 'chats', 'satires', 'app_state', 'blob_storage'] as StoreName[]).forEach(
        (storeName) => ensureStore(storeName),
      );
      request.onsuccess?.();
    });

    return request;
  });

  return { open, stores };
}

describe('DatabaseServiceCore', () => {
  let service: DatabaseServiceCore;
  let idb: ReturnType<typeof createVaultIndexedDBMock>;

  beforeEach(() => {
    idb = createVaultIndexedDBMock();
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
    vi.stubGlobal('IDBKeyRange', {
      bound: (...args: unknown[]) => ({ bound: args }),
      lowerBound: (value: unknown) => ({ lower: value }),
      upperBound: (value: unknown) => ({ upper: value }),
    });
    vi.stubGlobal('indexedDB', { open: idb.open });
    vi.spyOn(CryptoGuard.prototype, 'encrypt').mockImplementation(async (data) => ({
      ...(data as object),
      isEncrypted: true,
      cipher: new Uint8Array([1, 2, 3]).buffer,
    }));
    vi.spyOn(CryptoGuard.prototype, 'decrypt').mockImplementation(async (data) => {
      const record = data as Record<string, unknown>;
      if (record.isEncrypted) {
        const { isEncrypted: _e, cipher: _c, ...rest } = record;
        return rest;
      }
      return data;
    });
    service = new DatabaseServiceCore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('stores and retrieves encrypted records', async () => {
    const item = { id: 'analysis-1', title: 'Test theory', timestamp: Date.now() };
    await service.put('analyses', item);

    const loaded = await service.get<typeof item>('analyses', 'analysis-1');
    expect(loaded?.title).toBe('Test theory');
  });

  it('serves repeated reads from LRU cache', async () => {
    const item = { id: 'analysis-2', title: 'Cached', timestamp: Date.now() };
    await service.put('analyses', item);

    const encryptSpy = vi.spyOn(CryptoGuard.prototype, 'decrypt');
    encryptSpy.mockClear();

    await service.get('analyses', 'analysis-2');
    await service.get('analyses', 'analysis-2');

    expect(encryptSpy).toHaveBeenCalledTimes(1);
  });

  it('deletes records and invalidates cache entries', async () => {
    const item = { id: 'analysis-3', title: 'Delete me', timestamp: Date.now() };
    await service.put('analyses', item);
    await service.delete('analyses', 'analysis-3');

    const loaded = await service.get('analyses', 'analysis-3');
    expect(loaded).toBeUndefined();
  });

  it('returns all decrypted items via getAll', async () => {
    await service.put('analyses', { id: 'a1', title: 'One', timestamp: 1 });
    await service.put('analyses', { id: 'a2', title: 'Two', timestamp: 2 });

    const all = await service.getAll<{ id: string; title: string }>('analyses');
    expect(all).toHaveLength(2);
    expect(all.map((entry) => entry.title).sort()).toEqual(['One', 'Two']);
  });

  it('flushes batched writes', async () => {
    vi.useFakeTimers();
    const pending = service.putBatch('analyses', { id: 'batch-1', title: 'Batch', timestamp: Date.now() });
    await vi.runAllTimersAsync();
    await pending;

    const loaded = await service.get<{ title: string }>('analyses', 'batch-1');
    expect(loaded?.title).toBe('Batch');
    vi.useRealTimers();
  });

  it('retries failed transactions with exponential backoff', async () => {
    vi.useFakeTimers();
    let attempts = 0;

    const resultPromise = (service as unknown as {
      retryTransaction: <T>(fn: () => Promise<T>) => Promise<T>;
    }).retryTransaction(async () => {
      attempts += 1;
      if (attempts < 2) throw new Error('transient');
      return 'ok';
    });

    await vi.runAllTimersAsync();
    await expect(resultPromise).resolves.toBe('ok');
    expect(attempts).toBe(2);
    vi.useRealTimers();
  });

  it('query returns paginated items with hasMore flag', async () => {
    await service.put('analyses', { id: 'q1', title: 'One', timestamp: 1 });
    await service.put('analyses', { id: 'q2', title: 'Two', timestamp: 2 });

    const page = await service.query<{ id: string; title: string }>('analyses', {
      limit: 1,
      orderBy: 'desc',
    });

    expect(page.items).toHaveLength(1);
    expect(page.hasMore).toBe(true);
    expect(page.nextKey).toBeDefined();
  });
});
