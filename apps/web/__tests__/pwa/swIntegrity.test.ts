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
  async delete(req: { url: string } | string) {
    const url = typeof req === 'string' ? req : req.url;
    return this.entries.delete(url);
  }
}

function createSwHarness(options: {
  initialCaches?: Record<string, Record<string, Response>>;
  fetchImpl?: (input: string) => Promise<Response>;
}) {
  const store = new Map<string, MockCache>();
  for (const [name, entries] of Object.entries(options.initialCaches ?? {})) {
    store.set(name, new MockCache(entries));
  }

  const listeners = new Map<string, Array<(event: { waitUntil: (p: Promise<unknown>) => void }) => void>>();
  const skipWaiting = vi.fn(async () => undefined);
  const serviceWorker = { state: 'installing' };
  const selfMock = {
    registration: { scope: SCOPE },
    serviceWorker,
    skipWaiting,
    fetch: options.fetchImpl ?? (async () => new Response('export const ok = 1;', { status: 200 })),
    addEventListener(type: string, fn: (event: { waitUntil: (p: Promise<unknown>) => void }) => void) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type)?.push(fn);
    },
  };

  const cachesMock = {
    keys: vi.fn(async () => [...store.keys()]),
    open: vi.fn(async (name: string) => {
      if (!store.has(name)) store.set(name, new MockCache());
      return store.get(name)!;
    }),
    delete: vi.fn(async (name: string) => store.delete(name)),
  };

  runInNewContext(SW_INTEGRITY_SRC, { self: selfMock, caches: cachesMock, URL });

  async function dispatch(type: string) {
    const promises: Promise<unknown>[] = [];
    for (const fn of listeners.get(type) ?? []) {
      fn({ waitUntil: (p) => void promises.push(p) });
    }
    await Promise.all(promises);
  }

  return { selfMock, cachesMock, store, skipWaiting, serviceWorker, dispatch };
}

describe('sw-integrity precache guard and conditional self-heal (#210)', () => {
  it('conditionally calls skipWaiting when legacy precache has a 0-byte asset, without deleting legacy cache during install', async () => {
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
    });

    await dispatch('install');
    expect(skipWaiting).toHaveBeenCalledTimes(1);
    // Legacy cache MUST NOT be deleted while the old SW is still active during install.
    expect(store.has(LEGACY_CACHE)).toBe(true);
    expect(store.has(FOREIGN_CACHE)).toBe(true);

    // Only activate removes the superseded DisinfoDesk legacy precache, leaving foreign caches intact.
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
        // Even a broken foreign cache on the same origin must never trigger DisinfoDesk skipWaiting.
        [FOREIGN_CACHE]: {
          'https://qnbs.github.io/OtherApp/broken.js': new Response('', { status: 200 }),
        },
      },
    });

    await dispatch('install');
    expect(skipWaiting).not.toHaveBeenCalled();
  });

  it('detects missing startup assets referenced by precached index.html and scrubs corrupted entries in current cache', async () => {
    const { store, skipWaiting, dispatch } = createSwHarness({
      initialCaches: {
        [CURRENT_CACHE]: {
          [`${SCOPE}index.html`]: new Response('<html><script src="/DisinfoDesk/assets/missing-12345678.js"></script></html>', { status: 200 }),
          [`${SCOPE}assets/bad-12345678.js`]: new Response('<!-- CDN error -->\n<!DOCTYPE html><html></html>', { status: 200 }),
        },
      },
    });

    await dispatch('install');
    expect(skipWaiting).toHaveBeenCalledTimes(1);
    expect(store.get(CURRENT_CACHE)?.entries.has(`${SCOPE}assets/bad-12345678.js`)).toBe(false);
    expect(store.get(CURRENT_CACHE)?.entries.has(`${SCOPE}index.html`)).toBe(false);
  });

  it('fails closed during SW install when fetch returns a 0-byte or HTML-error asset', async () => {
    const { selfMock, serviceWorker, dispatch } = createSwHarness({
      fetchImpl: async (url) => {
        if (url.endsWith('empty.js')) return new Response('', { status: 200 });
        if (url.endsWith('html-as-js.js')) return new Response('<!DOCTYPE html><html>502</html>', { status: 200 });
        return new Response('export const ok = 1;', { status: 200 });
      },
    });

    await dispatch('install');
    await expect(selfMock.fetch(`${SCOPE}assets/empty.js`)).rejects.toThrow(/Refused corrupted precache response/);
    await expect(selfMock.fetch(`${SCOPE}assets/html-as-js.js`)).rejects.toThrow(/Refused corrupted precache response/);
    await expect(selfMock.fetch(`${SCOPE}assets/valid.js`)).resolves.toBeInstanceOf(Response);

    // After activation, runtime fetch guard is inactive.
    serviceWorker.state = 'activated';
    await dispatch('activate');
    await expect(selfMock.fetch(`${SCOPE}assets/empty.js`)).resolves.toBeInstanceOf(Response);
  });
});
