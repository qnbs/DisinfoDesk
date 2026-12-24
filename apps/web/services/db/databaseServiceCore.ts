import {
  DB_NAME, DB_VERSION, BROADCAST_CHANNEL, TTL_DEFAULT,
  CACHE_MAX_SIZE, CACHE_TTL, BATCH_DELAY, BATCH_MAX_SIZE,
} from './constants';
import type {
  StoreName,
  QueryOptions,
  CacheEntry,
  BatchOperation,
} from './types';
import { CryptoGuard } from './cryptoGuard';
import { keyOf, requestResult, toStoredRecord } from './records';

function serializeStoredRecord(record: Record<string, unknown>): string {
  return JSON.stringify(record, (_key, value: unknown) =>
    value instanceof ArrayBuffer ? Array.from(new Uint8Array(value)) : value);
}

function sameStoredRecord(left: Record<string, unknown> | undefined, right: Record<string, unknown> | undefined): boolean {
  if (left === undefined || right === undefined) return left === right;
  return serializeStoredRecord(left) === serializeStoredRecord(right);
}

export class DatabaseServiceCore {
  protected db: IDBDatabase | null = null;
  protected pendingOpen: Promise<IDBDatabase> | null = null;
  protected cryptoGuard = new CryptoGuard();
  protected broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL);
  protected subscribers: Array<() => void> = [];

  // === LRU CACHE ===
  protected cache = new Map<string, CacheEntry>();
  protected cacheSize = 0; // Total bytes in cache

  // === BATCH QUEUE ===
  protected batchQueue: BatchOperation[] = [];
  protected batchTimer: ReturnType<typeof setTimeout> | null = null;

  // === PERFORMANCE METRICS ===
  protected metrics = {
    transactionCount: 0,
    totalTransactionTime: 0,
    cacheHits: 0,
    cacheMisses: 0,
    lastCleanup: Date.now(),
    expiredRecords: 0,
    indexUsage: new Map<string, number>(),
  };

  constructor() {
    this.broadcastChannel.onmessage = (event: MessageEvent) => {
      if (event?.data?.op === 'clear_all') this.handleRemoteClear();
      this.invalidateCache();
      this.notifySubscribers();
    };
  }

  // === VAULT DELETION ===

  /** Set once the vault was cleared: a late save must not bring records back. */
  protected writesBlocked = false;
  private clearedListener: (() => void) | null = null;

  /** Called when another tab has cleared the vault; this tab should stop and reload. */
  onClearedElsewhere(listener: () => void): void {
    this.clearedListener = listener;
  }

  private handleRemoteClear(): void {
    this.writesBlocked = true;
    this.clearedListener?.();
  }

  /** Only after clearAll: what was encrypted with this key can never be read again. */
  destroyKey(): Promise<void> {
    return this.cryptoGuard.destroyKey();
  }

  private assertWritable(): void {
    if (this.writesBlocked) throw new Error('VAULT_CLEARED: the vault was deleted; reload to continue.');
  }

  // === CONNECTION MANAGEMENT ===

  protected async ensureDBOpen(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    if (this.pendingOpen) return this.pendingOpen;

    this.pendingOpen = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        const oldVersion = event.oldVersion;

        // === SCHEMA MIGRATIONS ===
        
        // V1->V2: Core Stores with Enhanced Indexes
        const stores = ['analyses', 'media_analyses', 'chats', 'satires'];
        stores.forEach(name => {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: 'id' });
            // Single timestamp index for backward compat
            store.createIndex('timestamp', 'timestamp', { unique: false });
            // Compound index for efficient range queries
            store.createIndex('timestamp_id', ['timestamp', 'id'], { unique: true });
            // TTL index for automatic cleanup
            store.createIndex('expiresAt', 'expiresAt', { unique: false });
          } else if (oldVersion < 4) {
            // Upgrade existing stores
            const tx = (event.target as IDBOpenDBRequest).transaction;
            const store = tx?.objectStore(name);
            if (store) {
              if (!store.indexNames.contains('timestamp_id')) {
                store.createIndex('timestamp_id', ['timestamp', 'id'], { unique: true });
              }
              if (!store.indexNames.contains('expiresAt')) {
                store.createIndex('expiresAt', 'expiresAt', { unique: false });
              }
            }
          }
        });

        // App State Store
        if (!db.objectStoreNames.contains('app_state')) {
          db.createObjectStore('app_state', { keyPath: 'key' });
        }

        // V3: Blob Storage (images)
        if (!db.objectStoreNames.contains('blob_storage')) {
          const blobStore = db.createObjectStore('blob_storage', { keyPath: 'id' });
          blobStore.createIndex('refCount', 'refCount', { unique: false });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        this.pendingOpen = null;
        resolve(this.db);
      };

      request.onerror = () => {
        this.pendingOpen = null;
        reject(request.error);
      };
    });

    return this.pendingOpen;
  }

  // === TRANSACTION EXECUTOR ===

  protected async executeTransaction<T>(
    storeNames: StoreName[],
    mode: IDBTransactionMode,
    callback: (stores: IDBObjectStore[]) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    const db = await this.ensureDBOpen();
    // From its creation on, IndexedDB orders this transaction against a clear.
    if (mode === 'readwrite') this.assertWritable();
    signal?.throwIfAborted();
    const tx = db.transaction(storeNames, mode);
    const stores = storeNames.map(name => tx.objectStore(name));

    // Listen before the callback runs: a transaction completes on its own once no request
    // is pending, so a listener added afterwards can miss the event and wait forever.
    const completed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));
    });
    // If the callback fails, its error is the one to report.
    completed.catch(() => undefined);

    // Callbacks must only await requests of this transaction. Awaiting anything else
    // (encryption, compression) lets the transaction finish underneath them.
    const abort = () => {
      try { tx.abort(); } catch { /* IndexedDB may already have committed. */ }
    };
    signal?.addEventListener('abort', abort, { once: true });
    try {
      const result = await callback(stores);
      await completed;
      return result;
    } finally {
      signal?.removeEventListener('abort', abort);
    }
  }

  // === RETRY LOGIC (Exponential Backoff) ===

  protected async retryTransaction<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    baseDelay = 100,
    signal?: AbortSignal,
  ): Promise<T> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt === maxRetries - 1 || this.writesBlocked || signal?.aborted) throw error;
        
        const delay = baseDelay * Math.pow(2, attempt);
        console.warn(`Transaction retry ${attempt + 1}/${maxRetries} in ${delay}ms`, error);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    throw new Error('Max retries exceeded');
  }

  // === PERFORMANCE MONITORING ===

  protected async measureTransaction<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    try {
      const result = await fn();
      const duration = performance.now() - start;
      this.metrics.transactionCount++;
      this.metrics.totalTransactionTime += duration;
      
      if (duration > 100) {
        console.warn(`Slow transaction: ${name} took ${duration.toFixed(2)}ms`);
      }
      
      return result;
    } catch (error) {
      console.error(`Transaction failed: ${name}`, error);
      throw error;
    }
  }

  // === LRU CACHE ===

  protected getCacheKey(store: StoreName, id: string): string {
    return `${store}:${id}`;
  }

  protected getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) {
      this.metrics.cacheMisses++;
      return null;
    }
    
    // Check TTL
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      this.cache.delete(key);
      this.cacheSize -= entry.size;
      this.metrics.cacheMisses++;
      return null;
    }
    
    entry.hits++;
    this.metrics.cacheHits++;
    
    // Move to end (LRU)
    this.cache.delete(key);
    this.cache.set(key, entry);
    
    return entry.data as T;
  }

  protected setInCache(key: string, data: unknown): void {
    const size = JSON.stringify(data).length;
    
    // LRU eviction if needed
    while (this.cache.size >= CACHE_MAX_SIZE) {
      const firstKey = this.cache.keys().next().value as string | undefined;
      if (!firstKey) break; // Safety check
      
      const firstEntry = this.cache.get(firstKey);
      this.cache.delete(firstKey);
      if (firstEntry) this.cacheSize -= firstEntry.size;
    }
    
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      hits: 0,
      size,
    });
    this.cacheSize += size;
  }

  /** Changes with every invalidation, so that a slow read cannot cache an outdated record. */
  private cacheGeneration = 0;

  protected invalidateCache(store?: StoreName, id?: string): void {
    this.cacheGeneration += 1;
    if (store && id) {
      const key = this.getCacheKey(store, id);
      const entry = this.cache.get(key);
      if (entry) {
        this.cache.delete(key);
        this.cacheSize -= entry.size;
      }
    } else if (store) {
      for (const [key, entry] of this.cache.entries()) {
        if (key.startsWith(`${store}:`)) {
          this.cache.delete(key);
          this.cacheSize -= entry.size;
        }
      }
    } else {
      this.cache.clear();
      this.cacheSize = 0;
    }
  }

  // === CRUD OPERATIONS (Cache-Aware) ===

  async get<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    // Check cache first
    const cacheKey = this.getCacheKey(storeName, id);
    const cached = this.getFromCache<T>(cacheKey);
    if (cached) return cached;
    
    const generation = this.cacheGeneration;
    return this.measureTransaction(`get_${storeName}`, async () => {
      const data = await this.executeTransaction([storeName], 'readonly', ([store]) =>
        requestResult<Record<string, unknown> | undefined>(store.get(id)));
      if (!data) return undefined;

      const decrypted = await this.cryptoGuard.decrypt(data) as T;
      if (generation === this.cacheGeneration) this.setInCache(cacheKey, decrypted);
      return decrypted;
    });
  }

  /** Encrypts a record and adds the plain key and index fields IndexedDB needs. */
  protected async seal(storeName: StoreName, data: unknown): Promise<Record<string, unknown>> {
    const record = data as Record<string, unknown>;
    const withTTL = {
      ...record,
      timestamp: (record.timestamp as number) || Date.now(),
      expiresAt: (record.expiresAt as number) || (Date.now() + TTL_DEFAULT),
    };
    return toStoredRecord(storeName, withTTL, await this.cryptoGuard.encrypt(withTTL));
  }

  async put<T>(storeName: StoreName, data: T, signal?: AbortSignal): Promise<void> {
    const key = keyOf(storeName, data); // fails at once; retrying cannot add a key
    const write = async () => {
      signal?.throwIfAborted();
      const stored = await this.seal(storeName, data);
      await this.measureTransaction(`put_${storeName}`, () =>
        this.executeTransaction([storeName], 'readwrite', ([store]) => requestResult(store.put(stored)), signal));
    };
    await this.retryTransaction(write, undefined, undefined, signal);

    this.invalidateCache(storeName, key);

    // Notify other tabs
    this.broadcastChannel.postMessage({ storeName, op: 'put' });
  }

  /** Encrypts a value, then commits it only while the observed stored record is unchanged. */
  protected async putIfUnchanged<T>(
    storeName: StoreName,
    data: T,
    expected: Record<string, unknown> | undefined,
  ): Promise<boolean> {
    const key = keyOf(storeName, data);
    const stored = await this.seal(storeName, data);
    const committed = await this.measureTransaction(`put_${storeName}`, () =>
      this.executeTransaction([storeName], 'readwrite', async ([store]) => {
        const current = await requestResult<Record<string, unknown> | undefined>(store.get(key));
        if (!sameStoredRecord(current, expected)) return false;
        await requestResult(store.put(stored));
        return true;
      }));
    if (!committed) return false;

    this.invalidateCache(storeName, key);
    this.broadcastChannel.postMessage({ storeName, op: 'put' });
    return true;
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    await this.retryTransaction(async () => {
      await this.measureTransaction(`delete_${storeName}`, async () => {
        await this.executeTransaction([storeName], 'readwrite', async (stores) => {
          const store = stores[0];
          await new Promise<void>((resolve, reject) => {
            const req = store.delete(id);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          });
        });
      });
    });
    
    this.invalidateCache(storeName, id);
    this.broadcastChannel.postMessage({ storeName, op: 'delete', id });
  }

  // === BATCH OPERATIONS ===

  async putBatch(storeName: StoreName, data: unknown): Promise<void> {
    return new Promise((resolve, reject) => {
      this.batchQueue.push({ store: storeName, data, resolve, reject });
      
      // Auto-flush if batch is full
      if (this.batchQueue.length >= BATCH_MAX_SIZE) {
        this.flushBatch();
      } else if (!this.batchTimer) {
        // Schedule flush
        this.batchTimer = setTimeout(() => this.flushBatch(), BATCH_DELAY);
      }
    });
  }

  protected async flushBatch(): Promise<void> {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    
    if (this.batchQueue.length === 0) return;
    
    const batch = [...this.batchQueue];
    this.batchQueue = [];
    
    // Group by store
    const byStore = new Map<StoreName, BatchOperation[]>();
    for (const op of batch) {
      if (!byStore.has(op.store)) {
        byStore.set(op.store, []);
      }
      byStore.get(op.store)!.push(op);
    }
    
    for (const [storeName, ops] of byStore.entries()) {
      await this.writeBatch(storeName, ops);
    }

    this.broadcastChannel.postMessage({ op: 'batch_flush', count: batch.length });
  }

  /** Writes one store's batch in a single transaction: all of it is stored, or none. */
  private async writeBatch(storeName: StoreName, ops: BatchOperation[]): Promise<void> {
    const sealed: Array<{ op: BatchOperation; stored: Record<string, unknown> }> = [];
    for (const op of ops) {
      try {
        sealed.push({ op, stored: await this.seal(storeName, op.data) });
      } catch (error) {
        op.reject(error as Error);
      }
    }
    if (sealed.length === 0) return;

    try {
      await this.measureTransaction(`batch_${storeName}`, () =>
        this.executeTransaction([storeName], 'readwrite', ([store]) =>
          Promise.all(sealed.map(({ stored }) => requestResult(store.put(stored))))));
      sealed.forEach(({ op }) => {
        this.invalidateCache(storeName, keyOf(storeName, op.data));
        op.resolve();
      });
    } catch (error) {
      sealed.forEach(({ op }) => op.reject(error as Error));
    }
  }

  // === STREAMING (Memory-Efficient) ===

  async *streamAll<T>(storeName: StoreName): AsyncGenerator<T> {
    await this.ensureDBOpen();
    
    const records: Array<Record<string, unknown>> = [];
    await this.executeTransaction([storeName], 'readonly', async (stores) => {
      const store = stores[0];
      
      // Use compound index if available for better performance
      const indexName = store.indexNames.contains('timestamp_id') ? 'timestamp_id' : 'timestamp';
      const source = store.indexNames.contains(indexName) ? store.index(indexName) : store;
      const request = source.openCursor(null, 'prev');
      
      // Track index usage
      this.metrics.indexUsage.set(indexName, (this.metrics.indexUsage.get(indexName) || 0) + 1);
      
      await new Promise<void>((resolve, reject) => {
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) {
            resolve();
            return;
          }

          records.push(cursor.value as Record<string, unknown>);
          cursor.continue();
        };
        request.onerror = () => reject(request.error);
      });
    });

    for (const record of records) {
      yield await this.cryptoGuard.decrypt(record) as T;
    }
  }

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const items: T[] = [];
    for await (const item of this.streamAll<T>(storeName)) {
      items.push(item);
    }
    return items;
  }

  // === PAGINATED QUERIES ===

  async query<T>(
    storeName: StoreName,
    options: QueryOptions = {}
  ): Promise<{ items: T[]; hasMore: boolean; nextKey?: string }> {
    const { limit = 20, offset = 0, orderBy = 'desc', startKey, endKey } = options;
    const records: Array<Record<string, unknown>> = [];
    let skipped = 0;
    let lastKey: string | undefined;
    
    await this.executeTransaction([storeName], 'readonly', async (stores) => {
      const store = stores[0];
      
      // Use compound index for better performance
      const indexName = store.indexNames.contains('timestamp_id') ? 'timestamp_id' : 'timestamp';
      const index = store.indexNames.contains(indexName) ? store.index(indexName) : store;
      
      // Track index usage
      this.metrics.indexUsage.set(indexName, (this.metrics.indexUsage.get(indexName) || 0) + 1);
      
      let range: IDBKeyRange | undefined;
      if (startKey && endKey) {
        range = IDBKeyRange.bound(startKey, endKey);
      } else if (startKey) {
        range = IDBKeyRange.lowerBound(startKey);
      } else if (endKey) {
        range = IDBKeyRange.upperBound(endKey);
      }
      
      const direction = orderBy === 'desc' ? 'prev' : 'next';
      const request = index.openCursor(range, direction);
      
      await new Promise<void>((resolve, reject) => {
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) {
            resolve();
            return;
          }
          
          // Skip offset
          if (skipped < offset) {
            skipped++;
            cursor.continue();
            return;
          }
          
          // Check limit
          if (records.length >= limit) {
            lastKey = cursor.key as string;
            resolve();
            return;
          }
          
          records.push(cursor.value as Record<string, unknown>);
          lastKey = cursor.key as string;
          
          cursor.continue();
        };
        request.onerror = () => reject(request.error);
      });
    });
    
    const items = await Promise.all(records.map((record) => this.cryptoGuard.decrypt(record) as Promise<T>));
    return {
      items,
      hasMore: items.length === limit,
      nextKey: lastKey,
    };
  }

  protected notifySubscribers(): void {
    this.subscribers.forEach((cb) => cb());
  }
}
