// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DatabaseService } from '../../../services/db/databaseService';

class MockBroadcastChannel {
  onmessage: ((event: MessageEvent) => void) | null = null;
  postMessage() {}
  close() {}
}

describe('DatabaseService', () => {
  let service: DatabaseService;

  beforeEach(() => {
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
    vi.stubGlobal('navigator', {
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 2_000_000, quota: 10_000_000 }),
      },
    });
    vi.stubGlobal('IDBKeyRange', {
      upperBound: (value: number) => ({ upper: value }),
    });
    service = new DatabaseService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reduxStorage getItem returns persisted value field', async () => {
    vi.spyOn(service, 'get').mockResolvedValue({ key: 'root_settings', value: '{"language":"de"}' });

    const value = await service.reduxStorage.getItem('root_settings');
    expect(value).toBe('{"language":"de"}');
    expect(service.get).toHaveBeenCalledWith('app_state', 'root_settings');
  });

  it('reduxStorage setItem writes app_state record', async () => {
    const putSpy = vi.spyOn(service, 'put').mockResolvedValue(undefined);

    await service.reduxStorage.setItem('ui_state', 'payload');
    expect(putSpy).toHaveBeenCalledWith('app_state', { key: 'ui_state', value: 'payload' });
  });

  it('reduxStorage removeItem deletes by key', async () => {
    const deleteSpy = vi.spyOn(service, 'delete').mockResolvedValue(undefined);

    await service.reduxStorage.removeItem('ui_state');
    expect(deleteSpy).toHaveBeenCalledWith('app_state', 'ui_state');
  });

  it('reports storage quota usage', async () => {
    const quota = await service.checkQuota();
    expect(quota.percentage).toBeCloseTo(0.2, 1);
    expect(quota.usage).toBe(2_000_000);
  });

  it('exposes performance metrics with zero baseline', () => {
    const metrics = service.getPerformanceMetrics();
    expect(metrics.transactionCount).toBeGreaterThanOrEqual(0);
    expect(metrics.cacheHitRate).toBeGreaterThanOrEqual(0);
  });

  it('returns zero quota when storage API is unavailable', async () => {
    vi.stubGlobal('navigator', {});
    const quota = await service.checkQuota();
    expect(quota).toEqual({ usage: 0, available: 0, percentage: 0 });
  });

  it('exports full database snapshot as JSON blob', async () => {
    vi.spyOn(service, 'getAll').mockResolvedValue([]);
    const blob = await service.exportFullDatabase();
    expect(blob.type).toBe('application/json');
    const text = await blob.text();
    const parsed = JSON.parse(text) as { meta: { app: string }; analyses: unknown[] };
    expect(parsed.meta.app).toBe('DisinfoDesk_Vault');
    expect(parsed.analyses).toEqual([]);
  });

  it('exports old logs without the provider key they contain', async () => {
    const key = 'AQ.' + 'Ab8_-'.repeat(10);
    const value = JSON.stringify({ logs: JSON.stringify([{ message: `bad key ${key}` }]) });
    vi.spyOn(service, 'getAll').mockImplementation(async (name) => (name === 'app_state' ? [{ key: 'persist:root_settings', value }] : []) as never);
    const text = await (await service.exportFullDatabase()).text();
    expect(text).not.toContain('Ab8_-');
    const { settings } = JSON.parse(text) as { settings: { value: string }[] };
    expect(JSON.parse(JSON.parse(settings[0].value).logs)).toEqual([{ message: 'bad key [REDACTED]' }]);
  });

  it('exports pasted keys nowhere, also after a line break in stored state, and keeps the rest', async () => {
    const key = 'AIza' + 'Zz9_-'.repeat(7);
    const image = `data:image/png;base64,iVBOR/${key}`;
    const messages = [{ role: 'user', text: `My key:\n${key}\nWhy does it fail?` }];
    vi.spyOn(service, 'getAll').mockImplementation(async (name) => ({
      chats: [{ id: 'c1', messages }],
      satires: [{ id: 's1', content: key, image }],
      app_state: [{ key: 'persist:ui_state', value: JSON.stringify({ chat: JSON.stringify({ messages }) }) }],
    })[name as string] ?? [] as never);
    const { chats, satires, settings } = JSON.parse(await (await service.exportFullDatabase()).text());
    const redacted = [{ role: 'user', text: 'My key:\n[REDACTED]\nWhy does it fail?' }];
    expect(chats).toEqual([{ id: 'c1', messages: redacted }]);
    expect(satires).toEqual([{ id: 's1', content: '[REDACTED]', image }]);
    expect(JSON.parse(JSON.parse(settings[0].value).chat).messages).toEqual(redacted);
  });

  it('subscribe notifies and allows unsubscribe', () => {
    const callback = vi.fn();
    const unsubscribe = service.subscribe(callback);
    service['subscribers'].forEach((cb) => cb());
    expect(callback).toHaveBeenCalledOnce();
    unsubscribe();
    service['subscribers'].forEach((cb) => cb());
    expect(callback).toHaveBeenCalledOnce();
  });

  it('delegates convenience CRUD methods to put/get', async () => {
    const analysis = { id: 'a1', title: 'Test', timestamp: Date.now() };
    const putSpy = vi.spyOn(service, 'put').mockResolvedValue(undefined);
    const getSpy = vi.spyOn(service, 'get').mockResolvedValue(analysis);

    await service.saveAnalysis(analysis as never);
    expect(putSpy).toHaveBeenCalledWith('analyses', analysis);

    const result = await service.getAnalysis('a1');
    expect(getSpy).toHaveBeenCalledWith('analyses', 'a1');
    expect(result).toEqual(analysis);
  });

  it('cleanupExpiredRecords returns zero when no expired rows exist', async () => {
    const internal = service as unknown as {
      executeTransaction: <T>(
        stores: string | string[],
        mode: IDBTransactionMode,
        callback: (stores: IDBObjectStore[]) => Promise<T>,
      ) => Promise<T>;
    };
    vi.spyOn(internal, 'executeTransaction').mockImplementation(async (_stores, _mode, callback) => {
      const mockStore = {
        indexNames: { contains: () => false },
      };
      return callback([mockStore as never]);
    });

    const removed = await service.cleanupExpiredRecords();
    expect(removed).toBe(0);
  });

  it('cleanupExpiredRecords deletes expired rows and broadcasts count', async () => {
    const postSpy = vi.spyOn(service['broadcastChannel'], 'postMessage');
    const internal = service as unknown as {
      executeTransaction: <T>(
        stores: string | string[],
        mode: IDBTransactionMode,
        callback: (stores: IDBObjectStore[]) => Promise<T>,
      ) => Promise<T>;
    };
    vi.spyOn(internal, 'executeTransaction').mockImplementation(async (_stores, _mode, callback) => {
      let deleted = false;
      const mockStore = {
        indexNames: { contains: (name: string) => name === 'expiresAt' },
        index: () => ({
          openCursor: () => {
            const req = {
              result: null as IDBCursorWithValue | null,
              onsuccess: null as (() => void) | null,
              onerror: null as (() => void) | null,
            };
            queueMicrotask(() => {
              if (!deleted) {
                deleted = true;
                req.result = {
                  delete: vi.fn(),
                  continue: () => {
                    req.result = null;
                    req.onsuccess?.();
                  },
                } as unknown as IDBCursorWithValue;
              } else {
                req.result = null;
              }
              req.onsuccess?.();
            });
            return req;
          },
        }),
      };
      return callback([mockStore as never]);
    });

    const removed = await service.cleanupExpiredRecords();
    expect(removed).toBeGreaterThan(0);
    expect(postSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'cleanup' }));
  });

  it('warns when quota exceeds threshold', async () => {
    vi.stubGlobal('navigator', {
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 9_000_000, quota: 10_000_000 }),
      },
    });
    const postSpy = vi.spyOn(service['broadcastChannel'], 'postMessage');
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const quota = await service.checkQuota();
    expect(quota.percentage).toBeGreaterThan(0.8);
    expect(postSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'quota_warning' }));
    warnSpy.mockRestore();
  });

  it('getPerformanceMetrics computes averages from metrics', () => {
    service['metrics'].transactionCount = 4;
    service['metrics'].totalTransactionTime = 200;
    service['metrics'].cacheHits = 3;
    service['metrics'].cacheMisses = 1;
    service['metrics'].lastCleanup = 123;
    service['metrics'].expiredRecords = 5;

    const metrics = service.getPerformanceMetrics();
    expect(metrics.averageTransactionTime).toBe(50);
    expect(metrics.cacheHitRate).toBeCloseTo(0.75);
    expect(metrics.expiredRecords).toBe(5);
  });

  it('getStorageStats aggregates record counts and quota', async () => {
    const mockDb = {
      objectStoreNames: ['analyses', 'chats'] as unknown as DOMStringList,
    };
    const internal = service as unknown as {
      ensureDBOpen: () => Promise<IDBDatabase>;
      executeTransaction: <T>(
        stores: string | string[],
        mode: IDBTransactionMode,
        callback: (stores: IDBObjectStore[]) => Promise<T>,
      ) => Promise<T>;
    };
    vi.spyOn(internal, 'ensureDBOpen').mockResolvedValue(mockDb as unknown as IDBDatabase);
    vi.spyOn(internal, 'executeTransaction').mockImplementation(async (_stores, _mode, callback) => {
      const mockStore = {
        count: () => {
          const req = {
            result: 2,
            onsuccess: null as (() => void) | null,
            onerror: null as (() => void) | null,
          };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
        openCursor: () => {
          const req = {
            result: null as IDBCursorWithValue | null,
            onsuccess: null as (() => void) | null,
          };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
      };
      return callback([mockStore as never]);
    });

    const stats = await service.getStorageStats();
    expect(stats.totalRecords).toBe(4);
    expect(stats.encrypted).toBe(true);
    expect(stats.quotaUsage).toBeCloseTo(0.2, 1);
  });

  it('delegates media, chat, and satire convenience methods', async () => {
    const putSpy = vi.spyOn(service, 'put').mockResolvedValue(undefined);
    const getSpy = vi.spyOn(service, 'get').mockResolvedValue({ id: 'm1' });

    await service.saveMediaAnalysis({ id: 'm1' } as never);
    await service.saveChat({ id: 'c1' } as never);
    await service.saveSatire({ id: 's1' } as never);
    await service.getMediaAnalysis('m1');

    expect(putSpy).toHaveBeenCalledWith('media_analyses', { id: 'm1' });
    expect(putSpy).toHaveBeenCalledWith('chats', { id: 'c1' });
    expect(putSpy).toHaveBeenCalledWith('satires', { id: 's1' });
    expect(getSpy).toHaveBeenCalledWith('media_analyses', 'm1');
  });

  it('clear wipes store and broadcasts', async () => {
    const postSpy = vi.spyOn(service['broadcastChannel'], 'postMessage');
    const internal = service as unknown as {
      executeTransaction: <T>(
        stores: string | string[],
        mode: IDBTransactionMode,
        callback: (stores: IDBObjectStore[]) => Promise<T>,
      ) => Promise<T>;
    };
    vi.spyOn(internal, 'executeTransaction').mockImplementation(async (_stores, _mode, callback) => {
      const mockStore = {
        clear: () => {
          const req = { onsuccess: null as (() => void) | null, onerror: null as (() => void) | null };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
      };
      return callback([mockStore as never]);
    });

    await service.clear('analyses');
    expect(postSpy).toHaveBeenCalledWith(expect.objectContaining({ op: 'clear', storeName: 'analyses' }));
  });

  it('deleteBatch removes ids and broadcasts count', async () => {
    const postSpy = vi.spyOn(service['broadcastChannel'], 'postMessage');
    const internal = service as unknown as {
      executeTransaction: <T>(
        stores: string | string[],
        mode: IDBTransactionMode,
        callback: (stores: IDBObjectStore[]) => Promise<T>,
      ) => Promise<T>;
    };
    vi.spyOn(internal, 'executeTransaction').mockImplementation(async (_stores, _mode, callback) => {
      const mockStore = {
        delete: (_id: string) => {
          const req = { onsuccess: null as (() => void) | null, onerror: null as (() => void) | null };
          queueMicrotask(() => req.onsuccess?.());
          return req;
        },
      };
      return callback([mockStore as never]);
    });

    await service.deleteBatch('chats', ['c1', 'c2']);
    expect(postSpy).toHaveBeenCalledWith(
      expect.objectContaining({ op: 'deleteBatch', storeName: 'chats', count: 2 }),
    );
  });

  it('saveImageBlob stores decoded blob payload', async () => {
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const putSpy = vi.spyOn(service, 'put').mockResolvedValue(undefined);

    await service.saveImageBlob('img-1', tinyPng);
    expect(putSpy).toHaveBeenCalledWith(
      'blob_storage',
      expect.objectContaining({ id: 'img-1', mimeType: 'image/png', refCount: 1 }),
    );
  });

  it('getImageBlob returns null when record missing', async () => {
    vi.spyOn(service, 'get').mockResolvedValue(undefined);
    const result = await service.getImageBlob('missing');
    expect(result).toBeNull();
  });

  it('does not treat a German empty-storage tab startup language as an edit over another tab saving English (#225)', async () => {
    vi.stubGlobal('navigator', {
      languages: ['de-DE'],
      language: 'de-DE',
      storage: {
        estimate: vi.fn().mockResolvedValue({ usage: 2_000_000, quota: 10_000_000 }),
      },
    });

    const otherTabStored = JSON.stringify({
      config: JSON.stringify({}),
      language: JSON.stringify('en'),
      logs: JSON.stringify([]),
      activeTab: JSON.stringify('GENERAL'),
    });
    const internal = service as unknown as {
      readRootSettings: (key: string) => Promise<{ stored: Record<string, unknown> | undefined; value: string | null }>;
      putIfUnchanged: (storeName: string, record: { key: string; value: string }, expected: unknown) => Promise<boolean>;
    };

    const readSpy = vi.spyOn(internal, 'readRootSettings')
      .mockResolvedValueOnce({ stored: undefined, value: null })
      .mockResolvedValueOnce({ stored: { key: 'persist:root_settings', value: otherTabStored }, value: otherTabStored })
      .mockResolvedValueOnce({ stored: { key: 'persist:root_settings', value: otherTabStored }, value: otherTabStored });
    const committedValues: string[] = [];
    vi.spyOn(internal, 'putIfUnchanged')
      .mockImplementationOnce(async (_store, record) => {
        committedValues.push(record.value);
        return false; // simulate concurrent retry before first successful commit
      })
      .mockImplementationOnce(async (_store, record) => {
        committedValues.push(record.value);
        return true;
      });

    expect(await service.reduxStorage.getItem('persist:root_settings')).toBeNull();

    const germanTabCandidate = JSON.stringify({
      config: JSON.stringify({}),
      language: JSON.stringify('de'),
      logs: JSON.stringify([]),
      activeTab: JSON.stringify('PRIVACY'),
    });
    await service.reduxStorage.setItem('persist:root_settings', germanTabCandidate);

    expect(readSpy).toHaveBeenCalledTimes(3);
    expect(committedValues).toHaveLength(2);
    for (const raw of committedValues) {
      const merged = JSON.parse(raw) as { language: string; activeTab: string };
      expect(JSON.parse(merged.language)).toBe('en');
      expect(JSON.parse(merged.activeTab)).toBe('PRIVACY');
    }
  });
});
