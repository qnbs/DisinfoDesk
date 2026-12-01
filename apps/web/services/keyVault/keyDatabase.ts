/** How long a deletion waits for tabs that do not give way. */
const BLOCKED_MS = 3000;

/** A database with a single store. One shared connection that gives way to other tabs. */
export class KeyDatabase {
  private opening: Promise<IDBDatabase> | null = null;
  /** Called when the connection ends. Afterwards, the database can be a different one. */
  onDisconnect: (() => void) | null = null;

  constructor(
    private readonly name: string,
    private readonly storeName: string,
    private readonly storeOptions?: IDBObjectStoreParameters,
  ) {}

  private connect(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.name, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(this.storeName, this.storeOptions);
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onclose = () => this.forget();
        db.onversionchange = () => {
          this.forget();
          db.close();
        };
        resolve(db);
      };
    });
  }

  private forget() {
    this.opening = null;
    this.onDisconnect?.();
  }

  private open(): Promise<IDBDatabase> {
    this.opening ??= this.connect().catch((error: unknown) => {
      this.forget();
      throw error;
    });
    return this.opening;
  }

  /**
   * Runs one transaction. Resolves with what `work` passes to `finish`, but only after the commit:
   * a key that is used and never stored makes its records unreadable.
   */
  async transact<T>(
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore, finish: (value: T) => void) => void,
  ): Promise<T> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      let result: T;
      const tx = db.transaction(this.storeName, mode);
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error ?? new Error('TRANSACTION_ABORTED'));
      work(tx.objectStore(this.storeName), (value) => {
        result = value;
      });
    });
  }

  get(id: string): Promise<unknown> {
    return this.transact('readonly', (store, finish) => {
      const request = store.get(id);
      request.onsuccess = () => finish(request.result);
    });
  }

  /**
   * Empties the store first, because a tab with an old version of the app can block the deletion.
   * Rejects if it keeps doing so: what it writes afterwards would remain.
   */
  async destroy(): Promise<void> {
    await this.transact<void>('readwrite', (store) => void store.clear());
    const opening = this.opening;
    this.forget();
    (await opening)?.close();
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase(this.name);
      request.onsuccess = () => resolve();
      // A tab with an old version reloads after the vault was cleared. If it does not, it can still write.
      request.onblocked = () => void setTimeout(() => reject(new Error('KEY_DATABASE_IN_USE')), BLOCKED_MS);
      request.onerror = () => reject(request.error);
    });
  }
}
