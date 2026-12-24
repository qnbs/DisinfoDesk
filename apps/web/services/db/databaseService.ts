import {
  StoredAnalysis, StoredChat, StoredSatire, StoredMediaAnalysis
} from '../../types';
import { DEFAULT_SETTINGS } from '../../config/system';
import { resolveInitialLanguage } from '../../utils/languageResolution';
import { DB_VERSION, QUOTA_WARNING_THRESHOLD } from './constants';
import type { StoreName, StorageStats, PerformanceMetrics } from './types';
import { DatabaseServiceCore } from './databaseServiceCore';
import { requestResult } from './records';
import { redactProviderKeys } from '../../utils/redactSecrets';
import { askOnceAfterSaving } from '../persistentStorage';

const ROOT_SETTINGS_STORAGE_KEY = 'persist:root_settings';
type JsonRecord = Record<string, unknown>;

function createEmptyRootSettingsBaseline(): string {
  return JSON.stringify({
    config: JSON.stringify(DEFAULT_SETTINGS),
    language: JSON.stringify(resolveInitialLanguage()),
    logs: JSON.stringify([]),
    activeTab: JSON.stringify('GENERAL'),
  });
}

function parseJsonRecord(value: unknown): JsonRecord | null {
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? parsed as JsonRecord
      : null;
  } catch {
    return null;
  }
}

function hasOwn(record: JsonRecord, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function sameJsonValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

/** Merge only fields changed by this tab into the latest IndexedDB value. */
function mergeChangedFields(baseline: JsonRecord, candidate: JsonRecord, latest: JsonRecord): JsonRecord {
  const merged = { ...latest };
  const keys = new Set([...Object.keys(baseline), ...Object.keys(candidate)]);
  for (const key of keys) {
    const candidateHasKey = hasOwn(candidate, key);
    const baselineHasKey = hasOwn(baseline, key);
    const unchanged = candidateHasKey === baselineHasKey && sameJsonValue(candidate[key], baseline[key]);
    if (unchanged) continue;
    if (candidateHasKey) merged[key] = candidate[key];
    else delete merged[key];
  }
  return merged;
}

interface ParsedRootSettings {
  root: JsonRecord;
  config: JsonRecord;
}

interface RootSettingsWrite {
  key: string;
  value: string;
}

function parseRootSettings(raw: string | null): ParsedRootSettings | null {
  if (raw === null) return null;
  const root = parseJsonRecord(raw);
  if (root === null) return null;
  const config = parseJsonRecord(root.config);
  if (config === null) return null;
  return { root, config };
}

function mergePersistedRootSettings(baselineRaw: string, candidateRaw: string, latestRaw: string | null): string {
  const baseline = parseRootSettings(baselineRaw);
  const candidate = parseRootSettings(candidateRaw);
  if (baseline === null) return candidateRaw;
  if (candidate === null) return candidateRaw;

  const latest = parseRootSettings(latestRaw);
  if (latestRaw !== null) {
    if (latest === null) return candidateRaw;
  }
  const target = latest ?? baseline;
  const merged = mergeChangedFields(baseline.root, candidate.root, target.root);
  merged.config = JSON.stringify(mergeChangedFields(baseline.config, candidate.config, target.config));
  return JSON.stringify(merged);
}

/** Adds what a store does not have yet, `records[i]` to `stores[i]`, and returns how many that were. */
async function addRecords(stores: readonly IDBObjectStore[], records: readonly Record<string, unknown>[][]): Promise<number> {
  let count = 0;
  for (const [index, store] of stores.entries()) {
    for (const record of records[index]) {
      if (await requestResult(store.getKey(record.id as string)) !== undefined) continue;
      await requestResult(store.add(record));
      count += 1;
    }
  }
  return count;
}

export class DatabaseService extends DatabaseServiceCore {
  private rootSettingsBaseline: string | null = null;
  private rootSettingsWriteQueue: Promise<void> = Promise.resolve();
  private latestRootSettingsWrite: Promise<void> = Promise.resolve();

  /** Redux Persist handles adapter errors internally, so its flush result cannot confirm this write. */
  public waitForRootSettingsWrite(): Promise<void> {
    return this.latestRootSettingsWrite;
  }

  private enqueueRootSettingsWrite(operation: () => Promise<void>): Promise<void> {
    const queued = this.rootSettingsWriteQueue.then(operation);
    this.rootSettingsWriteQueue = queued.catch(() => undefined);
    return queued;
  }

  private async persistRootSettings(write: RootSettingsWrite): Promise<void> {
    // Capture the baseline only when this write reaches the head of the same-tab queue.
    const baseline = this.rootSettingsBaseline ?? createEmptyRootSettingsBaseline();
    for (let attempt = 0; attempt < 5; attempt++) {
      const latest = await this.readRootSettings(write.key);
      const merged = mergePersistedRootSettings(baseline, write.value, latest.value);
      const committed = await this.putIfUnchanged('app_state', { key: write.key, value: merged }, latest.stored);
      if (!committed) continue;
      this.rootSettingsBaseline = write.value;
      return;
    }
    throw new Error('SETTINGS_CONCURRENT_UPDATE: Could not persist settings after repeated concurrent updates.');
  }

  private async readRootSettings(key: string): Promise<{
    stored: Record<string, unknown> | undefined;
    value: string | null;
  }> {
    const stored = await this.executeTransaction(['app_state'], 'readonly', async ([store]) =>
      requestResult<Record<string, unknown> | undefined>(store.get(key)));
    if (!stored) return { stored: undefined, value: null };

    const decrypted = await this.cryptoGuard.decrypt(stored) as { value?: unknown };
    return {
      stored,
      value: typeof decrypted.value === 'string' ? decrypted.value : null,
    };
  }

  constructor() {
    super();
    this.scheduleCleanup();
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      setInterval(() => this.checkMemoryPressure(), 60000);
    }
  }

  // === TTL CLEANUP ===

  private autoCleanup = false;

  /** Expired records are only deleted while the user has enabled it in the settings. */
  setAutoCleanup(enabled: boolean): void {
    this.autoCleanup = enabled;
  }

  private scheduleCleanup(): void {
    setInterval(() => {
      if (!this.autoCleanup) return;
      this.cleanupExpiredRecords().catch((error) => console.error('TTL cleanup failed', error));
    }, 60 * 60 * 1000); // Every hour
  }

  async cleanupExpiredRecords(): Promise<number> {
    let expiredCount = 0;
    const now = Date.now();
    
    const stores: StoreName[] = ['analyses', 'media_analyses', 'chats', 'satires'];
    
    for (const storeName of stores) {
      await this.executeTransaction([storeName], 'readwrite', async (stores) => {
        const store = stores[0];
        
        if (!store.indexNames.contains('expiresAt')) return;
        
        const index = store.index('expiresAt');
        const range = IDBKeyRange.upperBound(now);
        const request = index.openCursor(range);
        
        await new Promise<void>((resolve, reject) => {
          request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) {
              cursor.delete();
              expiredCount++;
              cursor.continue();
            } else {
              resolve();
            }
          };
          request.onerror = () => reject(request.error);
        });
      });
    }
    
    this.metrics.expiredRecords += expiredCount;
    this.metrics.lastCleanup = now;
    
    if (expiredCount > 0) {
      console.warn(`TTL Cleanup: Removed ${expiredCount} expired records`);
      this.broadcastChannel.postMessage({ type: 'cleanup', count: expiredCount });
    }
    
    return expiredCount;
  }

  // === QUOTA MANAGEMENT ===

  async checkQuota(): Promise<{ usage: number; available: number; percentage: number }> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      const usage = estimate.usage || 0;
      const available = estimate.quota || 0;
      const percentage = available > 0 ? usage / available : 0;
      
      if (percentage > QUOTA_WARNING_THRESHOLD) {
        console.warn(`⚠️ Storage quota: ${(percentage * 100).toFixed(1)}% used (${(usage / 1024 / 1024).toFixed(2)} MB / ${(available / 1024 / 1024).toFixed(2)} MB)`);
        this.broadcastChannel.postMessage({ type: 'quota_warning', percentage });
      }
      
      return { usage, available, percentage };
    }
    return { usage: 0, available: 0, percentage: 0 };
  }

  private async checkMemoryPressure(): Promise<void> {
    const quota = await this.checkQuota();
    if (quota.percentage > 0.9) {
      // High memory pressure - clear cache
      this.invalidateCache();
      console.warn('Memory pressure detected - cache cleared');
    }
  }

  // === STORAGE STATISTICS ===

  async getStorageStats(): Promise<StorageStats> {
    const stats: StorageStats = {
      usageBytes: 0,
      recordCounts: {
        analyses: 0,
        media_analyses: 0,
        chats: 0,
        satires: 0,
        app_state: 0,
        blob_storage: 0,
      },
      totalRecords: 0,
      encrypted: true, // All data is encrypted
      compressionRatio: 1,
      indexUsage: Object.fromEntries(this.metrics.indexUsage),
    };

    const db = await this.ensureDBOpen();
    const storeNames = Array.from(db.objectStoreNames) as StoreName[];

    let totalStoredBytes = 0;
    let totalRawBytes = 0;

    // Count records in each store
    await Promise.all(storeNames.map(async (storeName) => {
      const count = await this.executeTransaction([storeName], 'readonly', async (stores) => {
        const store = stores[0];
        return new Promise<number>((resolve, reject) => {
          const req = store.count();
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      });
      stats.recordCounts[storeName] = count;
      stats.totalRecords += count;
    }));

    // Sample-based size estimation (first 20 records)
    await Promise.all(storeNames.map(async (storeName) => {
      await this.executeTransaction([storeName], 'readonly', async (stores) => {
        const store = stores[0];
        const request = store.openCursor();
        let samples = 0;

        await new Promise<void>((resolve) => {
          request.onsuccess = () => {
            const cursor = request.result;
            if (cursor && samples < 20) {
              const val = cursor.value;
              const json = JSON.stringify(val);
              totalStoredBytes += json.length;

              if (val.isEncrypted && val.cipher) {
                totalRawBytes += val.cipher.byteLength * 4; // Estimate 4x compression
              } else {
                totalRawBytes += json.length;
              }

              samples++;
              cursor.continue();
            } else {
              resolve();
            }
          };
        });
      });
    }));

    // Extrapolate total size
    if (stats.totalRecords > 0 && totalStoredBytes > 0) {
      stats.usageBytes = totalStoredBytes * (stats.totalRecords / Math.max(1, 20));
      stats.compressionRatio = totalRawBytes > 0 ? parseFloat((totalStoredBytes / totalRawBytes).toFixed(2)) : 1;
    }

    // Add quota information
    const quota = await this.checkQuota();
    stats.quotaUsage = quota.percentage;
    stats.quotaAvailable = quota.available;

    return stats;
  }

  // === PERFORMANCE METRICS ===

  getPerformanceMetrics(): PerformanceMetrics {
    return {
      transactionCount: this.metrics.transactionCount,
      averageTransactionTime: this.metrics.transactionCount > 0 
        ? this.metrics.totalTransactionTime / this.metrics.transactionCount 
        : 0,
      cacheHitRate: (this.metrics.cacheHits + this.metrics.cacheMisses) > 0
        ? this.metrics.cacheHits / (this.metrics.cacheHits + this.metrics.cacheMisses)
        : 0,
      lastCleanup: this.metrics.lastCleanup,
      expiredRecords: this.metrics.expiredRecords,
    };
  }

  // === EXPORT/IMPORT ===

  /** How many records of a store were saved after a point in time, counted without reading them. */
  countSince(storeName: 'analyses' | 'media_analyses' | 'chats' | 'satires', time: number): Promise<number> {
    return this.executeTransaction([storeName], 'readonly', ([store]) =>
      requestResult(store.index('timestamp').count(IDBKeyRange.lowerBound(time, true))));
  }

  async exportFullDatabase(): Promise<Blob> {
    const data = {
      analyses: await this.getAll('analyses'),
      media_analyses: await this.getAll('media_analyses'),
      chats: await this.getAll('chats'),
      satires: await this.getAll('satires'),
      settings: await this.getAll('app_state'),
      meta: {
        timestamp: Date.now(),
        version: DB_VERSION,
        app: 'DisinfoDesk_Vault',
        schema: 'v4_optimized',
      },
    };
    // People share exports. Old logs can contain a key, and so can anything that was typed or pasted.
    const withoutKeys = (_name: string, value: unknown) => typeof value === 'string' ? redactProviderKeys(value) : value;
    return new Blob([JSON.stringify(data, withoutKeys, 2)], { type: 'application/json' });
  }

  /** The IDs of all records of a store, read without decrypting them. */
  async idsOf(storeName: StoreName): Promise<Set<string>> {
    const keys = await this.executeTransaction([storeName], 'readonly', ([store]) => requestResult(store.getAllKeys()));
    return new Set(keys.map(String));
  }

  /**
   * Adds the records that are missing and leaves existing ones as they are, in one transaction: everything or nothing.
   * Returns how many were added.
   */
  async addMissing(records: Partial<Record<StoreName, readonly unknown[]>>): Promise<number> {
    const storeNames = (Object.keys(records) as StoreName[]).filter((name) => records[name]?.length);
    if (storeNames.length === 0) return 0;
    // Encrypted first, because a transaction ends while anything else is awaited.
    const sealed: Record<string, unknown>[][] = [];
    for (const name of storeNames) sealed.push(await Promise.all((records[name] ?? []).map((record) => this.seal(name, record))));

    const added = await this.executeTransaction(storeNames, 'readwrite', (stores) => addRecords(stores, sealed).catch((error: unknown) => {
      // An exception alone does not undo what was already added.
      try { stores[0].transaction.abort(); } catch { /* A failed request has already ended it. */ }
      throw error;
    }));
    for (const storeName of storeNames) {
      this.invalidateCache(storeName);
      this.broadcastChannel.postMessage({ storeName, op: 'put' });
    }
    return added;
  }

  // === REDUX PERSIST ADAPTER ===

  public reduxStorage = {
    getItem: async (key: string): Promise<string | null> => {
      const res = key === ROOT_SETTINGS_STORAGE_KEY
        ? (await this.readRootSettings(key)).value
        : (await this.get<{ key: string; value: string }>('app_state', key))?.value ?? null;
      if (key === ROOT_SETTINGS_STORAGE_KEY) {
        this.rootSettingsBaseline = res ?? createEmptyRootSettingsBaseline();
      }
      return res;
    },
    setItem: async (key: string, value: string): Promise<void> => {
      if (key !== ROOT_SETTINGS_STORAGE_KEY) {
        await this.put('app_state', { key, value });
        return;
      }
      this.latestRootSettingsWrite = this.enqueueRootSettingsWrite(() => this.persistRootSettings({ key, value }));
      return this.latestRootSettingsWrite;
    },
    removeItem: async (key: string): Promise<void> => {
      if (key === ROOT_SETTINGS_STORAGE_KEY) {
        return this.enqueueRootSettingsWrite(async () => {
          await this.delete('app_state', key);
          this.rootSettingsBaseline = createEmptyRootSettingsBaseline();
        });
      }
      await this.delete('app_state', key);
    },
  };

  // === SUBSCRIBER PATTERN ===

  subscribe(callback: () => void): () => void {
    this.subscribers.push(callback);
    return () => {
      const index = this.subscribers.indexOf(callback);
      if (index >= 0) this.subscribers.splice(index, 1);
    };
  }

  // === BLOB STORAGE ===

  async saveImageBlob(id: string, base64: string): Promise<void> {
    const mimeType = base64.split(',')[0].split(':')[1].split(';')[0];
    // Records are serialized as JSON before encryption, which would turn a Blob into {}.
    await this.put('blob_storage', { id, data: base64, mimeType, refCount: 1 });
  }

  async getImageBlob(id: string): Promise<string | null> {
    const record = await this.get<{ data: string; mimeType: string }>('blob_storage', id);
    return record?.data ?? null;
  }

  // === CONVENIENCE METHODS ===

  async saveAnalysis(item: StoredAnalysis, signal?: AbortSignal): Promise<void> {
    await (signal ? this.put('analyses', item, signal) : this.put('analyses', item));
    void askOnceAfterSaving();
  }

  async getAnalysis(id: string): Promise<StoredAnalysis | undefined> {
    return this.get<StoredAnalysis>('analyses', id);
  }

  async saveMediaAnalysis(item: StoredMediaAnalysis, signal?: AbortSignal): Promise<void> {
    await (signal ? this.put('media_analyses', item, signal) : this.put('media_analyses', item));
    void askOnceAfterSaving();
  }

  async getMediaAnalysis(id: string): Promise<StoredMediaAnalysis | undefined> {
    return this.get<StoredMediaAnalysis>('media_analyses', id);
  }

  async saveChat(item: StoredChat): Promise<void> {
    await this.put('chats', item);
    void askOnceAfterSaving();
  }

  async saveSatire(item: StoredSatire): Promise<void> {
    await this.put('satires', item);
    void askOnceAfterSaving();
  }

  /**
   * Deletes every record in one transaction: everything or nothing. Earlier writes finish
   * first, later ones are rejected until the page reloads, here and in other tabs.
   */
  async clearAll(): Promise<void> {
    const db = await this.ensureDBOpen();
    const storeNames = Array.from(db.objectStoreNames) as StoreName[];
    try {
      await this.executeTransaction(storeNames, 'readwrite', (stores) => {
        this.writesBlocked = true; // this transaction exists, so every later one is refused
        return Promise.all(stores.map((store) => requestResult(store.clear())));
      });
    } catch (error) {
      this.writesBlocked = false;
      throw error;
    }
    this.invalidateCache();
    this.broadcastChannel.postMessage({ op: 'clear_all' });
  }

  // === CLEAR STORE ===
  async clear(storeName: StoreName): Promise<void> {
    await this.retryTransaction(async () => {
      await this.measureTransaction(`clear_${storeName}`, async () => {
        await this.executeTransaction([storeName], 'readwrite', async (stores) => {
          const store = stores[0];
          await new Promise<void>((resolve, reject) => {
            const req = store.clear();
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          });
        });
      });
    });
    
    this.invalidateCache(storeName);
    this.broadcastChannel.postMessage({ storeName, op: 'clear' });
  }

  // === BATCH DELETE ===
  async deleteBatch(storeName: StoreName, ids: string[]): Promise<void> {
    await this.retryTransaction(async () => {
      await this.measureTransaction(`deleteBatch_${storeName}`, async () => {
        await this.executeTransaction([storeName], 'readwrite', async (stores) => {
          const store = stores[0];
          
          for (const id of ids) {
            await new Promise<void>((resolve, reject) => {
              const req = store.delete(id);
              req.onsuccess = () => resolve();
              req.onerror = () => reject(req.error);
            });
          }
        });
      });
    });
    
    // Invalidate cache for all deleted IDs
    ids.forEach(id => this.invalidateCache(storeName, id));
    
    this.broadcastChannel.postMessage({ storeName, op: 'deleteBatch', count: ids.length });
  }
}

export const dbService = new DatabaseService();
