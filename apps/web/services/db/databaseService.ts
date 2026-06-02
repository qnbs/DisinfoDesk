import {
  StoredAnalysis, StoredChat, StoredSatire, StoredMediaAnalysis
} from '../../types';
import { DB_VERSION, QUOTA_WARNING_THRESHOLD } from './constants';
import type { StoreName, StorageStats, PerformanceMetrics } from './types';
import { DatabaseServiceCore } from './databaseServiceCore';

export class DatabaseService extends DatabaseServiceCore {
  constructor() {
    super();
    this.scheduleCleanup();
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      setInterval(() => this.checkMemoryPressure(), 60000);
    }
  }

  // === TTL CLEANUP ===

  private scheduleCleanup(): void {
    setInterval(async () => {
      await this.cleanupExpiredRecords();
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
    return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  }

  // === REDUX PERSIST ADAPTER ===

  public reduxStorage = {
    getItem: async (key: string): Promise<string | null> => {
      const res = await this.get<{ key: string; value: string }>('app_state', key);
      return res ? res.value : null;
    },
    setItem: async (key: string, value: string): Promise<void> => {
      await this.put('app_state', { key, value });
    },
    removeItem: async (key: string): Promise<void> => {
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
    // Convert base64 to Blob (33% space savings)
    const byteString = atob(base64.split(',')[1]);
    const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeString });

    await this.put('blob_storage', { id, data: blob, mimeType: mimeString, refCount: 1 });
  }

  async getImageBlob(id: string): Promise<string | null> {
    const record = await this.get<{ data: Blob; mimeType: string }>('blob_storage', id);
    if (!record) return null;

    // Convert Blob back to base64
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(record.data);
    });
  }

  // === CONVENIENCE METHODS ===

  async saveAnalysis(item: StoredAnalysis): Promise<void> {
    return this.put('analyses', item);
  }

  async getAnalysis(id: string): Promise<StoredAnalysis | undefined> {
    return this.get<StoredAnalysis>('analyses', id);
  }

  async saveMediaAnalysis(item: StoredMediaAnalysis): Promise<void> {
    return this.put('media_analyses', item);
  }

  async getMediaAnalysis(id: string): Promise<StoredMediaAnalysis | undefined> {
    return this.get<StoredMediaAnalysis>('media_analyses', id);
  }

  async saveChat(item: StoredChat): Promise<void> {
    return this.put('chats', item);
  }

  async saveSatire(item: StoredSatire): Promise<void> {
    return this.put('satires', item);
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
