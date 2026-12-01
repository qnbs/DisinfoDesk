import { CRYPTO_ALGO } from './constants';
import { KeyDatabase } from '../keyVault/keyDatabase';
import { ProtectedKey, type KeySlot } from '../keyVault/protectedKey';
import { readItem, removeItem } from '../../utils/safeStorage';
import { compressData, decompressData } from './compression';
import type { StoredEncryptedData } from './types';

const LEGACY_KEY_ITEM = 'disinfoDesk_masterKey';

function readLegacyKey(): JsonWebKey | null {
  const encoded = readItem(LEGACY_KEY_ITEM);
  if (!encoded) return null;
  try {
    return JSON.parse(atob(encoded)) as JsonWebKey;
  } catch {
    console.warn('Legacy key migration failed');
    return null;
  }
}

/** Fails if the key is there and cannot be removed, so that the deletion is not reported as complete. */
function deleteLegacyKey(): void {
  if (readItem(LEGACY_KEY_ITEM) !== null) localStorage.removeItem(LEGACY_KEY_ITEM);
}

const masterKeySlot: KeySlot = {
  id: 'master_encryption_key',
  read: (record) => (record as CryptoKey | JsonWebKey | undefined) ?? null,
  write(store, key) {
    store.put(key, this.id);
  },
  legacy: { read: readLegacyKey, remove: () => removeItem(LEGACY_KEY_ITEM) },
};

export class CryptoGuard {
  private key: CryptoKey | null = null;
  private readonly protectedKey = new ProtectedKey(new KeyDatabase('DisinfoDesk_CryptoKeys', 'keys'), masterKeySlot);

  async init(): Promise<void> {
    this.key = await this.protectedKey.load();
  }

  /**
   * Deletes the key. Records that were encrypted with it can no longer be read. The old key comes first:
   * a tab that is replacing it looks for it once more before it stores anything.
   */
  async destroyKey(): Promise<void> {
    try {
      deleteLegacyKey();
    } finally {
      await this.protectedKey.destroy();
      this.key = null;
    }
  }

  async encrypt(data: unknown): Promise<StoredEncryptedData> {
    await this.init();
    // Held on to: a deletion can change it while this waits.
    const { key } = this;
    if (!key) throw new Error('Encryption key not initialized');

    const compressed = await compressData(data);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const cipher = await window.crypto.subtle.encrypt({ name: CRYPTO_ALGO, iv }, key, compressed);

    if (!(await this.protectedKey.isStored(key))) {
      this.protectedKey.forget();
      throw new Error('VAULT_CLEARED: the vault was deleted; reload to continue.');
    }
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
