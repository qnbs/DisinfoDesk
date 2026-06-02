import { CRYPTO_ALGO } from './constants';
import { compressData, decompressData } from './compression';
import type { StoredEncryptedData } from './types';

export class CryptoGuard {
  private key: CryptoKey | null = null;
  private readonly keyDB = 'DisinfoDesk_CryptoKeys';
  private readonly keyStore = 'keys';
  private readonly masterKeyId = 'master_encryption_key';

  async init() {
    if (this.key) return;

    const db = await this.openKeyDB();
    const existingKey = await this.loadKey(db);

    if (existingKey) {
      this.key = existingKey;
    } else {
      this.key = await window.crypto.subtle.generateKey(
        { name: CRYPTO_ALGO, length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
      await this.saveKey(db, this.key);
    }
  }

  private async openKeyDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.keyDB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.keyStore)) {
          db.createObjectStore(this.keyStore);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async loadKey(db: IDBDatabase): Promise<CryptoKey | null> {
    return new Promise((resolve, reject) => {
      const tx = db.transaction([this.keyStore], 'readonly');
      const store = tx.objectStore(this.keyStore);
      const request = store.get(this.masterKeyId);

      request.onsuccess = async () => {
        if (!request.result) {
          const legacyKey = localStorage.getItem('disinfoDesk_masterKey');
          if (legacyKey) {
            try {
              const jwk = JSON.parse(atob(legacyKey));
              const key = await window.crypto.subtle.importKey(
                'jwk',
                jwk,
                { name: CRYPTO_ALGO },
                true,
                ['encrypt', 'decrypt']
              );
              await this.saveKey(db, key);
              localStorage.removeItem('disinfoDesk_masterKey');
              resolve(key);
              return;
            } catch (e) {
              console.warn('Legacy key migration failed', e);
            }
          }
          resolve(null);
        } else {
          const jwk = request.result;
          const key = await window.crypto.subtle.importKey(
            'jwk',
            jwk,
            { name: CRYPTO_ALGO },
            true,
            ['encrypt', 'decrypt']
          );
          resolve(key);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  private async saveKey(db: IDBDatabase, key: CryptoKey): Promise<void> {
    const jwk = await window.crypto.subtle.exportKey('jwk', key);
    return new Promise((resolve, reject) => {
      const tx = db.transaction([this.keyStore], 'readwrite');
      const store = tx.objectStore(this.keyStore);
      const request = store.put(jwk, this.masterKeyId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async encrypt(data: unknown): Promise<StoredEncryptedData> {
    await this.init();
    if (!this.key) throw new Error('Encryption key not initialized');

    const compressed = await compressData(data);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const cipher = await window.crypto.subtle.encrypt({ name: CRYPTO_ALGO, iv }, this.key, compressed);

    return { iv: iv.buffer, cipher, isEncrypted: true };
  }

  async decrypt(record: Record<string, unknown>): Promise<unknown> {
    if (!record || !record.isEncrypted) return record;

    await this.init();
    if (!this.key) throw new Error('Decryption key not initialized');

    try {
      const decrypted = await window.crypto.subtle.decrypt(
        { name: CRYPTO_ALGO, iv: record.iv as BufferSource },
        this.key,
        record.cipher as BufferSource
      );
      return await decompressData(decrypted);
    } catch (e) {
      console.error('Decryption failed', e);
      throw new Error('Vault Access Denied: Decryption Failed', { cause: e });
    }
  }
}
