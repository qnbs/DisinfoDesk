// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const SW_INTEGRITY_SRC = readFileSync(resolve(__dirname, '../../public/sw-integrity.js'), 'utf8');
const SCOPE = 'https://qnbs.github.io/DisinfoDesk/';
const LEGACY_CACHE = `workbox-precache-v2-${SCOPE}`;
const CURRENT_CACHE = `disinfodesk-v2-precache-v2-${SCOPE}`;
const FOREIGN_CACHE = 'workbox-precache-v2-https://qnbs.github.io/OtherApp/';

class MockCache {
  readonly entries = new Map<string, Response>();
  readonly deleteSpy = vi.fn();
  constructor(initial: Record<string, Response> = {}) {
    for (const [url, resp] of Object.entries(initial)) this.entries.set(url, resp);
  }
  async keys() {
    return [...this.entries.keys()].map((url) => ({ url }));
  }
  async match(req: { url: string } | string) {
    const url = typeof req === 'string' ? req : req.url;
    return this.entries.get(url);
  }
  async put(req: { url: string } | string, resp: Response) {
    const url = typeof req === 'string' ? req : req.url;
    this.entries.set(url, resp);
  }
  async delete(req: { url: string } | string) {
    const url = typeof req === 'string' ? req : req.url;
    this.deleteSpy(url);
    return this.entries.delete(url);
  }
}

type SwEvent = { waitUntil: (p: Promise<unknown>) => void };

type CachesApi = {
  open: (name: string) => Promise<MockCache>;
  match: (req: { url: string } | string, options?: { cacheName?: string }) => Promise<Response | undefined>;
};

function createMockCaches(store: Map<string, MockCache>) {
  const matchFromStore = async (req: { url: string } | string, opts?: { cacheName?: string }) => {
    if (opts?.cacheName) return store.get(opts.cacheName)?.match(req);
    for (const cache of store.values()) {
      const hit = await cache.match(req);
      if (hit) return hit;
    }
    return undefined;
  };
  return {
    keys: vi.fn(async () => [...store.keys()]),
    open: vi.fn(async (name: string) => {
      if (!store.has(name)) store.set(name, new MockCache());
      return store.get(name)!;
    }),
    match: vi.fn(matchFromStore),
    delete: vi.fn(async (name: string) => store.delete(name)),
  };
}

function createSwHarness(options: {
  initialCaches?: Record<string, Record<string, Response>>;
  fetchImpl?: (input: string) => Promise<Response>;
  workboxInstall?: (cachesMock: CachesApi, fetchFn: (url: string) => Promise<Response>) => Promise<void>;
}) {
  const store = new Map<string, MockCache>();
  for (const [name, entries] of Object.entries(options.initialCaches ?? {})) {
    store.set(name, new MockCache(entries));
  }

  const listeners = new Map<string, Array<(event: SwEvent) => void>>();
  const skipWaiting = vi.fn(async () => undefined);
  const serviceWorker = { state: 'installing' };
  const selfMock = {
    registration: { scope: SCOPE },
    serviceWorker,
    skipWaiting,
    fetch: options.fetchImpl ?? (async () => new Response('export const ok = 1;', { status: 200 })),
    addEventListener(type: string, fn: (event: SwEvent) => void) {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
  };

  const cachesMock = createMockCaches(store);
  runInNewContext(SW_INTEGRITY_SRC, { self: selfMock, caches: cachesMock, URL });

  selfMock.addEventListener('install', (event) => {
    event.waitUntil(
      options.workboxInstall
        ? options.workboxInstall(cachesMock, (url) => selfMock.fetch(url))
        : Promise.resolve(),
    );
  });

  async function dispatch(type: string) {
    const promises: Promise<unknown>[] = [];
    for (const fn of listeners.get(type) ?? []) {
      fn({ waitUntil: (p) => void promises.push(p) });
    }
    await Promise.all(promises);
  }

  return { selfMock, cachesMock, store, skipWaiting, serviceWorker, dispatch };
}

describe('sw-integrity serialized precache guard and conditional self-heal (#210, #518)', () => {
  it('conditionally calls skipWaiting when legacy precache has a 0-byte asset without deleting legacy cache during install', async () => {
    const { store, skipWaiting, cachesMock, dispatch } = createSwHarness({
      initialCaches: {
        [LEGACY_CACHE]: {
          [`${SCOPE}index.html`]: new Response('<html><script src="/DisinfoDesk/assets/models-BTqYnD75.js"></script></html>', { status: 200 }),
          [`${SCOPE}assets/models-BTqYnD75.js`]: new Response('', { status: 200, headers: { 'content-length': '0' } }),
        },
        [FOREIGN_CACHE]: {
          'https://qnbs.github.io/OtherApp/app.js': new Response('', { status: 200 }),
        },
      },
      workboxInstall: async (cachesApi, fetchFn) => {
        const cache = await cachesApi.open(CURRENT_CACHE);
        await cache.put(`${SCOPE}index.html`, new Response('<html><script src="/DisinfoDesk/assets/models-BTqYnD75.js"></script></html>', { status: 200 }));
        await cache.put(`${SCOPE}assets/models-BTqYnD75.js`, await fetchFn(`${SCOPE}assets/models-BTqYnD75.js`));
      },
    });

    await dispatch('install');
    expect(skipWaiting).toHaveBeenCalledTimes(1);
    expect(store.has(LEGACY_CACHE)).toBe(true);
    expect(store.get(LEGACY_CACHE)?.deleteSpy).not.toHaveBeenCalled();
    expect(store.has(FOREIGN_CACHE)).toBe(true);

    await dispatch('activate');
    expect(cachesMock.delete).toHaveBeenCalledWith(LEGACY_CACHE);
    expect(store.has(LEGACY_CACHE)).toBe(false);
    expect(store.has(FOREIGN_CACHE)).toBe(true);
  });

  it('does NOT call skipWaiting when existing DisinfoDesk precache is healthy (preserves D-7 update consent)', async () => {
    const { skipWaiting, dispatch } = createSwHarness({
      initialCaches: {
        [LEGACY_CACHE]: {
          [`${SCOPE}index.html`]: new Response('<html><script src="/DisinfoDesk/assets/models-BTqYnD75.js"></script></html>', { status: 200 }),
          [`${SCOPE}assets/models-BTqYnD75.js`]: new Response('export const t = 1;', { status: 200 }),
        },
        [FOREIGN_CACHE]: {
          'https://qnbs.github.io/OtherApp/broken.js': new Response('', { status: 200 }),
        },
      },
    });

    await dispatch('install');
    expect(skipWaiting).not.toHaveBeenCalled();
  });

  it('prevents Workbox cache-hit reuse of corrupted current-precache entries and atomically replaces them without deleting active entries', async () => {
    const badUrl = `${SCOPE}assets/models-BTqYnD75.js`;
    const { store, skipWaiting, dispatch } = createSwHarness({
      initialCaches: {
        [CURRENT_CACHE]: {
          [`${SCOPE}index.html`]: new Response('<html><script src="/DisinfoDesk/assets/models-BTqYnD75.js"></script></html>', { status: 200 }),
          [badUrl]: new Response('<!-- CDN error -->\n<!DOCTYPE html><html></html>', { status: 200 }),
        },
      },
      fetchImpl: async () => new Response('export const t = 1;', { status: 200 }),
      workboxInstall: async (cachesApi, fetchFn) => {
        // Simulate Workbox PrecacheStrategy calling caches.match(req, { cacheName }) before fetching.
        const existing = await cachesApi.match(badUrl, { cacheName: CURRENT_CACHE });
        expect(existing).toBeUndefined();
        const cache = await cachesApi.open(CURRENT_CACHE);
        await cache.put(badUrl, await fetchFn(badUrl));
      },
    });

    await dispatch('install');
    expect(skipWaiting).toHaveBeenCalledTimes(1);
    expect(store.get(CURRENT_CACHE)?.deleteSpy).not.toHaveBeenCalled();
    expect(await store.get(CURRENT_CACHE)?.entries.get(badUrl)?.text()).toBe('export const t = 1;');
  });

  it('qualifies only the new manifest keys during post-install so obsolete corrupted entries do not block repair', async () => {
    const oldIndex = `${SCOPE}index.html?__WB_REVISION__=old`;
    const oldBadChunk = `${SCOPE}assets/models-OLD12345.js`;
    const newIndex = `${SCOPE}index.html?__WB_REVISION__=new`;
    const newGoodChunk = `${SCOPE}assets/models-NEW67890.js`;
    const { store, skipWaiting, dispatch } = createSwHarness({
      initialCaches: {
        [CURRENT_CACHE]: {
          [oldIndex]: new Response('<html><script src="/DisinfoDesk/assets/models-OLD12345.js"></script></html>', { status: 200 }),
          [oldBadChunk]: new Response('', { status: 200, headers: { 'content-length': '0' } }),
        },
      },
      fetchImpl: async (url) => {
        if (url === newIndex) {
          return new Response('<html><script src="/DisinfoDesk/assets/models-NEW67890.js"></script></html>', { status: 200 });
        }
        return new Response('export const repaired = true;', { status: 200 });
      },
      workboxInstall: async (cachesApi, fetchFn) => {
        // Workbox checks and caches only the new manifest entries; obsolete keys remain until activate.
        expect(await cachesApi.match(newIndex, { cacheName: CURRENT_CACHE })).toBeUndefined();
        expect(await cachesApi.match(newGoodChunk, { cacheName: CURRENT_CACHE })).toBeUndefined();
        const cache = await cachesApi.open(CURRENT_CACHE);
        await cache.put(newIndex, await fetchFn(newIndex));
        await cache.put(newGoodChunk, await fetchFn(newGoodChunk));
      },
    });

    await dispatch('install');
    expect(skipWaiting).toHaveBeenCalledTimes(1);
    expect(store.get(CURRENT_CACHE)?.deleteSpy).not.toHaveBeenCalled();
    expect(store.get(CURRENT_CACHE)?.entries.has(oldBadChunk)).toBe(true);
    expect(await store.get(CURRENT_CACHE)?.entries.get(newGoodChunk)?.text()).toBe('export const repaired = true;');
  });

  it('rejects installation and skips skipWaiting when post-install qualification detects a missing/corrupted asset', async () => {
    const { store, skipWaiting, dispatch } = createSwHarness({
      initialCaches: {
        [CURRENT_CACHE]: {
          [`${SCOPE}index.html`]: new Response('<html><script src="/DisinfoDesk/assets/missing-12345678.js"></script></html>', { status: 200 }),
        },
      },
      workboxInstall: async () => undefined,
    });

    await expect(dispatch('install')).rejects.toThrow(/Post-install precache integrity validation failed/);
    expect(skipWaiting).not.toHaveBeenCalled();
    expect(store.get(CURRENT_CACHE)?.deleteSpy).not.toHaveBeenCalled();
  });

  it('fails closed during SW install on 0-byte 200, HTTP 204, HTTP 206 partial content, and HTML-error asset responses', async () => {
    const { selfMock, serviceWorker, dispatch } = createSwHarness({
      fetchImpl: async (url) => {
        if (url.endsWith('empty.js')) return new Response('', { status: 200 });
        if (url.endsWith('nocontent.js')) return new Response(null, { status: 204 });
        if (url.endsWith('partial.js')) return new Response('export const p = 1;', { status: 206 });
        if (url.endsWith('html-as-js.js')) return new Response('<!DOCTYPE html><html>502</html>', { status: 200 });
        return new Response('export const ok = 1;', { status: 200 });
      },
    });

    await dispatch('install');
    await expect(selfMock.fetch(`${SCOPE}assets/empty.js`)).rejects.toThrow(/Refused corrupted precache response/);
    await expect(selfMock.fetch(`${SCOPE}assets/nocontent.js`)).rejects.toThrow(/Refused corrupted precache response/);
    await expect(selfMock.fetch(`${SCOPE}assets/partial.js`)).rejects.toThrow(/Refused corrupted precache response/);
    await expect(selfMock.fetch(`${SCOPE}assets/html-as-js.js`)).rejects.toThrow(/Refused corrupted precache response/);
    await expect(selfMock.fetch(`${SCOPE}assets/valid.js`)).resolves.toBeInstanceOf(Response);

    serviceWorker.state = 'activated';
    await dispatch('activate');
    await expect(selfMock.fetch(`${SCOPE}assets/empty.js`)).resolves.toBeInstanceOf(Response);
  });
});
