// @vitest-environment node
/**
 * Persistence against a specification-compliant IndexedDB (#208).
 * The mocked suites accept records without a key and transactions that never finish,
 * so they cannot detect that nothing was stored.
 */
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatabaseService } from '@/services/db/databaseService';
import { DB_NAME } from '@/services/db/constants';
import type { StoreName } from '@/services/db/types';

const services: DatabaseService[] = [];

/** A new instance has no cache and no key: the equivalent of a new tab or a restart. */
function newSession(): DatabaseService {
  const service = new DatabaseService();
  services.push(service);
  return service;
}

function rawRecords(storeName: StoreName): Promise<Array<Record<string, unknown>>> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const all = open.result.transaction([storeName]).objectStore(storeName).getAll();
      all.onsuccess = () => {
        open.result.close();
        resolve(all.result);
      };
    };
  });
}

function serializeRootSettings(config: Record<string, unknown>): string {
  return JSON.stringify({
    config: JSON.stringify(config),
    language: JSON.stringify('en'),
    logs: JSON.stringify([]),
    activeTab: JSON.stringify('GENERAL'),
    _persist: JSON.stringify({ version: 8, rehydrated: true }),
  });
}

function readRootSettingsConfig(raw: string): Record<string, unknown> {
  return JSON.parse(JSON.parse(raw).config) as Record<string, unknown>;
}

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((complete) => { resolve = complete; });
  return { promise, resolve };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval'] });
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
});

afterEach(() => {
  services.splice(0).forEach((service) => service['broadcastChannel'].close());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('persistence across sessions', () => {
  it.each<StoreName>(['analyses', 'media_analyses', 'chats', 'satires'])('keeps records in %s', async (store) => {
    await newSession().put(store, { id: 'r1', title: 'Ärger & Ünicode', nested: { list: [1, 2] } });
    await expect(newSession().get(store, 'r1')).resolves.toMatchObject({
      id: 'r1', title: 'Ärger & Ünicode', nested: { list: [1, 2] },
    });
  });

  it('keeps redux-persist state, which is keyed by "key"', async () => {
    await newSession().reduxStorage.setItem('persist:root', '{"a":1}');
    await expect(newSession().reduxStorage.getItem('persist:root')).resolves.toBe('{"a":1}');
  });

  it('keeps images', async () => {
    const image = 'data:image/png;base64,iVBORw0KGgo=';
    await newSession().saveImageBlob('img', image);
    await expect(newSession().getImageBlob('img')).resolves.toBe(image);
  });

  it('reads records stored before encryption existed', async () => {
    const service = newSession();
    await service.getAll('chats');
    const db = await service['ensureDBOpen']();
    db.transaction(['chats'], 'readwrite').objectStore('chats').put({ id: 'old', title: 'plain', timestamp: 1 });
    await expect(newSession().get('chats', 'old')).resolves.toMatchObject({ title: 'plain' });
  });

  it('returns the new value after an update, also for app_state', async () => {
    const service = newSession();
    await service.reduxStorage.setItem('k', 'one');
    await service.reduxStorage.getItem('k');
    await service.reduxStorage.setItem('k', 'two');
    await expect(service.reduxStorage.getItem('k')).resolves.toBe('two');
  });
});

describe('confidentiality', () => {
  it('leaves only the key and index fields readable', async () => {
    await newSession().put('analyses', { id: 'r1', title: 'secret title', body: 'secret body' });
    const [stored] = await rawRecords('analyses');
    expect(Object.keys(stored).sort()).toEqual(['cipher', 'expiresAt', 'id', 'isEncrypted', 'iv', 'timestamp']);
    expect(new TextDecoder().decode(stored.cipher as ArrayBuffer)).not.toContain('secret');
  });

  it('uses a fresh IV for every write', async () => {
    const service = newSession();
    await service.put('chats', { id: 'a', text: 'same' });
    await service.put('chats', { id: 'b', text: 'same' });
    const ivs = (await rawRecords('chats')).map(({ iv }) => new Uint8Array(iv as ArrayBuffer).join());
    expect(new Set(ivs).size).toBe(2);
  });
});

describe('keys', () => {
  it('adopts a key from the old localStorage location and removes it there', async () => {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const legacy = new Map([['disinfoDesk_masterKey', btoa(JSON.stringify(await crypto.subtle.exportKey('jwk', key)))]]);
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => legacy.get(name) ?? null,
      removeItem: (name: string) => legacy.delete(name),
    });
    await newSession().put('chats', { id: 'a', text: 'A' });
    expect(legacy.size).toBe(0);

    const [stored] = await rawRecords('chats');
    await expect(
      crypto.subtle.decrypt({ name: 'AES-GCM', iv: stored.iv as ArrayBuffer }, key, stored.cipher as ArrayBuffer),
    ).resolves.toBeTruthy();
    await expect(newSession().get('chats', 'a')).resolves.toMatchObject({ text: 'A' });
  });

  it('creates a new key when the old one is unreadable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('localStorage', { getItem: () => 'not base64 json', removeItem: () => undefined });
    await newSession().put('chats', { id: 'a', text: 'A' });
    await expect(newSession().get('chats', 'a')).resolves.toMatchObject({ text: 'A' });
  });

  it('reports a manipulated record instead of returning it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const service = newSession();
    await service.put('chats', { id: 'a', text: 'A' });
    const [stored] = await rawRecords('chats');
    new Uint8Array(stored.cipher as ArrayBuffer)[0] ^= 1;
    const db = await service['ensureDBOpen']();
    db.transaction(['chats'], 'readwrite').objectStore('chats').put(stored);
    await expect(newSession().get('chats', 'a')).rejects.toThrow('Decryption Failed');
  });
});

describe('concurrency', () => {
  it('serializes rapid same-tab appearance changes while preserving concurrent settings and reload state', async () => {
    const initialConfig = {
      aiProvider: 'gemini',
      appearancePreference: 'dark',
      hasAcceptedPrivacy: false,
      acceptedPrivacyVersion: '',
    };
    const key = 'persist:root_settings';
    const seed = newSession();
    await seed.put('app_state', { key, value: serializeRootSettings(initialConfig) });

    const appearanceTab = newSession();
    const settingsTab = newSession();
    await Promise.all([
      appearanceTab.reduxStorage.getItem(key),
      settingsTab.reduxStorage.getItem(key),
    ]);

    const firstCommit = deferred();
    const releaseFirstCommit = deferred();
    const writer = appearanceTab as unknown as {
      putIfUnchanged: (
        storeName: StoreName,
        data: { key: string; value: string },
        expected: Record<string, unknown> | undefined,
      ) => Promise<boolean>;
    };
    const commit = writer.putIfUnchanged.bind(appearanceTab);
    let pauseFirstCommit = true;
    vi.spyOn(writer, 'putIfUnchanged').mockImplementation(async (storeName, data, expected) => {
      const committed = await commit(storeName, data, expected);
      if (pauseFirstCommit) {
        pauseFirstCommit = false;
        firstCommit.resolve();
        await releaseFirstCommit.promise;
      }
      return committed;
    });

    const lightWrite = appearanceTab.reduxStorage.setItem(
      key,
      serializeRootSettings({ ...initialConfig, appearancePreference: 'light' }),
    );
    await firstCommit.promise;

    // The light write is committed in IndexedDB but its adapter operation has not
    // returned yet, so the baseline for the next same-tab write is still pending.
    const darkWrite = appearanceTab.reduxStorage.setItem(
      key,
      serializeRootSettings({ ...initialConfig, appearancePreference: 'dark' }),
    );
    await settingsTab.reduxStorage.setItem(key, serializeRootSettings({
      ...initialConfig,
      aiProvider: 'ollama',
      hasAcceptedPrivacy: true,
      acceptedPrivacyVersion: '2026-12',
    }));

    releaseFirstCommit.resolve();
    await Promise.all([lightWrite, darkWrite]);

    const persisted = await newSession().reduxStorage.getItem(key);
    expect(persisted).not.toBeNull();
    expect(readRootSettingsConfig(persisted!)).toMatchObject({
      aiProvider: 'ollama',
      appearancePreference: 'dark',
      hasAcceptedPrivacy: true,
      acceptedPrivacyVersion: '2026-12',
    });
  });

  it('continues queued settings writes after a failed IndexedDB commit', async () => {
    const key = 'persist:root_settings';
    const initialConfig = {
      aiProvider: 'gemini',
      appearancePreference: 'dark',
      hasAcceptedPrivacy: false,
      acceptedPrivacyVersion: '',
    };
    const seed = newSession();
    await seed.put('app_state', { key, value: serializeRootSettings(initialConfig) });

    const service = newSession();
    await service.reduxStorage.getItem(key);
    const writer = service as unknown as {
      putIfUnchanged: (
        storeName: StoreName,
        data: { key: string; value: string },
        expected: Record<string, unknown> | undefined,
      ) => Promise<boolean>;
    };
    const commit = writer.putIfUnchanged.bind(service);
    vi.spyOn(writer, 'putIfUnchanged')
      .mockRejectedValueOnce(new Error('injected IndexedDB write failure'))
      .mockImplementation(commit);

    const light = serializeRootSettings({ ...initialConfig, appearancePreference: 'light' });
    await expect(service.reduxStorage.setItem(key, light)).rejects.toThrow('injected IndexedDB write failure');
    await expect(service.waitForRootSettingsWrite()).rejects.toThrow('injected IndexedDB write failure');
    await expect(service.reduxStorage.setItem(key, light)).resolves.toBeUndefined();
    await expect(service.waitForRootSettingsWrite()).resolves.toBeUndefined();

    const persisted = await newSession().reduxStorage.getItem(key);
    expect(persisted).not.toBeNull();
    expect(readRootSettingsConfig(persisted!).appearancePreference).toBe('light');
  });

  it('merges independent settings changes from stale redux-persist tabs', async () => {
    const initialConfig = {
      aiProvider: 'gemini',
      appearancePreference: 'dark',
      hasAcceptedPrivacy: false,
      acceptedPrivacyVersion: '',
    };
    const seed = newSession();
    const initialValue = serializeRootSettings(initialConfig);
    await seed.put('app_state', { key: 'persist:root_settings', value: initialValue });

    const appearanceTab = newSession();
    const settingsTab = newSession();
    await Promise.all([
      appearanceTab.reduxStorage.getItem('persist:root_settings'),
      settingsTab.reduxStorage.getItem('persist:root_settings'),
    ]);

    await Promise.all([
      settingsTab.reduxStorage.setItem('persist:root_settings', serializeRootSettings({
        ...initialConfig,
        aiProvider: 'ollama',
        hasAcceptedPrivacy: true,
        acceptedPrivacyVersion: '2026-12',
      })),
      appearanceTab.reduxStorage.setItem('persist:root_settings', serializeRootSettings({
        ...initialConfig,
        appearancePreference: 'light',
      })),
    ]);

    const persisted = await newSession().reduxStorage.getItem('persist:root_settings');
    expect(persisted).not.toBeNull();
    expect(readRootSettingsConfig(persisted!)).toMatchObject({
      aiProvider: 'ollama',
      appearancePreference: 'light',
      hasAcceptedPrivacy: true,
      acceptedPrivacyVersion: '2026-12',
    });
    const [stored] = await rawRecords('app_state');
    expect(stored).toMatchObject({ key: 'persist:root_settings', isEncrypted: true });
    expect(stored).not.toHaveProperty('value');
  });

  it('uses a single key when several writes start at once', async () => {
    const service = newSession();
    const ids = ['a', 'b', 'c', 'd', 'e'];
    await Promise.all(ids.map((id) => service.put('chats', { id, text: id })));
    const next = newSession();
    for (const id of ids) await expect(next.get('chats', id)).resolves.toMatchObject({ text: id });
  });

  it('lets two tabs that start together read each other', async () => {
    const [tabA, tabB] = [newSession(), newSession()];
    await Promise.all([tabA.put('chats', { id: 'a', text: 'A' }), tabB.put('chats', { id: 'b', text: 'B' })]);
    const next = newSession();
    await expect(next.get('chats', 'a')).resolves.toMatchObject({ text: 'A' });
    await expect(next.get('chats', 'b')).resolves.toMatchObject({ text: 'B' });
  });
});

describe('lists, batches and deletion', () => {
  const seed = async (service: DatabaseService) => {
    for (const n of [1, 2, 3]) await service.put('analyses', { id: `r${n}`, title: `T${n}`, timestamp: n });
  };

  it('lists newest first and pages through results', async () => {
    const service = newSession();
    await seed(service);
    const all = await newSession().getAll<{ id: string }>('analyses');
    expect(all.map(({ id }) => id)).toEqual(['r3', 'r2', 'r1']);

    const page = await newSession().query<{ id: string }>('analyses', { limit: 2 });
    expect(page.items.map(({ id }) => id)).toEqual(['r3', 'r2']);
    expect(page.hasMore).toBe(true);
    const rest = await newSession().query<{ id: string }>('analyses', { limit: 2, offset: 2 });
    expect(rest.items.map(({ id }) => id)).toEqual(['r1']);
  });

  it('stores batched writes', async () => {
    const service = newSession();
    await Promise.all(['x', 'y'].map((id) => service.putBatch('satires', { id, text: id })));
    await expect(newSession().getAll('satires')).resolves.toHaveLength(2);
  });

  it('rejects only the record without a key and stores the rest of the batch', async () => {
    const service = newSession();
    const results = await Promise.allSettled([
      service.putBatch('satires', { text: 'no id' }),
      service.putBatch('satires', { id: 'ok', text: 'fine' }),
    ]);
    expect(results.map(({ status }) => status)).toEqual(['rejected', 'fulfilled']);
    await expect(newSession().getAll('satires')).resolves.toHaveLength(1);
  });

  it('deletes one record, and everything on clearAll', async () => {
    const service = newSession();
    await seed(service);
    await service.reduxStorage.setItem('k', 'v');
    await service.saveImageBlob('img', 'data:image/png;base64,AA==');
    await service.delete('analyses', 'r1');
    await expect(newSession().getAll('analyses')).resolves.toHaveLength(2);

    await service.clearAll();
    for (const store of ['analyses', 'app_state', 'blob_storage'] as const) {
      expect(await rawRecords(store)).toEqual([]);
    }
  });
});

describe('deleting the vault', () => {
  it('rejects saves that arrive afterwards, so nothing comes back', async () => {
    const service = newSession();
    await service.put('chats', { id: 'early', text: 'x' });
    const inFlight = service.put('chats', { id: 'inflight', text: 'x' }).catch((error: Error) => error.message);
    await service.clearAll();
    await expect(service.put('chats', { id: 'late', text: 'x' })).rejects.toThrow('VAULT_CLEARED');
    await inFlight;
    expect(await rawRecords('chats')).toEqual([]);
  });

  it('stops other tabs as well', async () => {
    const [here, other] = [newSession(), newSession()];
    const stopped = new Promise<void>((resolve) => other.onClearedElsewhere(resolve));
    await other.put('chats', { id: 'a', text: 'A' });
    await here.clearAll();
    await stopped;
    await expect(other.put('chats', { id: 'b', text: 'B' })).rejects.toThrow('VAULT_CLEARED');
    expect(await rawRecords('chats')).toEqual([]);
  });

  it('changes nothing and stays usable when the deletion fails', async () => {
    const service = newSession();
    await service.put('chats', { id: 'a', text: 'A' });
    vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementationOnce(() => {
      throw new Error('quota');
    });
    await expect(service.clearAll()).rejects.toThrow('quota');
    await service.put('chats', { id: 'b', text: 'B' });
    expect(await rawRecords('chats')).toHaveLength(2);
  });
});

describe('races', () => {
  it('does not cache a record that was replaced while it was being decrypted', async () => {
    const service = newSession();
    await service.put('chats', { id: 'a', text: 'old' });
    const decrypt = service['cryptoGuard'].decrypt.bind(service['cryptoGuard']);
    vi.spyOn(service['cryptoGuard'], 'decrypt').mockImplementationOnce(async (record) => {
      await service.put('chats', { id: 'a', text: 'new' });
      return decrypt(record);
    });
    await service.get('chats', 'a');
    await expect(service.get('chats', 'a')).resolves.toMatchObject({ text: 'new' });
  });

  it('rejects a record without a key at once, without retrying', async () => {
    const service = newSession();
    const encrypt = vi.spyOn(service['cryptoGuard'], 'encrypt');
    await expect(service.put('chats', { text: 'no id' })).rejects.toThrow('without "id"');
    expect(encrypt).not.toHaveBeenCalled();
  });
});

describe('expiry', () => {
  it('deletes expired records only', async () => {
    const service = newSession();
    await service.put('chats', { id: 'old', expiresAt: 1 });
    await service.put('chats', { id: 'new' });
    await expect(service.cleanupExpiredRecords()).resolves.toBe(1);
    expect((await rawRecords('chats')).map(({ id }) => id)).toEqual(['new']);
  });

  it('never runs on its own unless the user enabled it', () => {
    const service = newSession();
    const cleanup = vi.spyOn(service, 'cleanupExpiredRecords').mockResolvedValue(0);
    vi.advanceTimersByTime(2 * 60 * 60 * 1000);
    expect(cleanup).not.toHaveBeenCalled();
    service.setAutoCleanup(true);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(cleanup).toHaveBeenCalledOnce();
  });
});

it('counts the records that were saved after a point in time', async () => {
  const service = newSession();
  for (const timestamp of [10, 20, 30]) await service.put('satires', { id: `s${timestamp}`, title: 'S', timestamp, content: 'Text' });
  expect(await service.countSince('satires', 0)).toBe(3);
  expect(await service.countSince('satires', 20)).toBe(1);
  expect(await service.countSince('chats', 0)).toBe(0);
});
