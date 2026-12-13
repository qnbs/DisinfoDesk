/* global self, caches, URL */
/* Service worker precache payload-sanity guard (non-empty/HTTP-200/non-HTML, not cryptographic SRI) and conditional self-heal (#210, #518). */
(() => {
  const LEGACY_PRECACHE_PREFIX = 'workbox-precache-v2-';
  const CURRENT_PRECACHE_PREFIX = 'disinfodesk-v2-precache-v2-';
  const ASSET_EXT_RE = /\.(?:js|mjs|css|html)(?:\?|$)/i;
  const HTML_EXT_RE = /\.html(?:\?|$)/i;
  const HTML_DOC_RE = /^<(?:!doctype|html)\b/i;
  const TAG_ATTR_RE = /<(?:script\b[^>]*\bsrc|link\b[^>]*\bhref)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  const STARTUP_ASSET_RE = /\/assets\/[^?#]+\.(?:js|css)$/i;

  function normalizeScope(rawScope) {
    return rawScope.endsWith('/') ? rawScope : `${rawScope}/`;
  }

  function stripLeadingHtmlComments(text) {
    let slice = text.trimStart();
    while (slice.startsWith('<!--')) {
      const end = slice.indexOf('-->');
      if (end === -1) break;
      slice = slice.slice(end + 3).trimStart();
    }
    return slice;
  }

  function isCorruptedAssetBody(url, body) {
    if (body.length === 0) return true;
    if (HTML_EXT_RE.test(url)) return false;
    return HTML_DOC_RE.test(stripLeadingHtmlComments(body.slice(0, 1024)));
  }

  /** Required full static assets must return HTTP 200 with a non-empty, non-HTML-error body (rejects 204/206/empty 2xx). */
  async function isResponseCorrupted(url, response) {
    if (!response) return false;
    if (response.status < 200 || response.status >= 300) return false;
    if (response.status !== 200) return true;
    if (response.headers.get('content-length') === '0') return true;
    const text = await response.clone().text();
    return isCorruptedAssetBody(url, text);
  }

  function extractStartupPaths(html, scopeUrl) {
    const paths = new Set();
    const scopeOrigin = new URL(scopeUrl).origin;
    for (const match of html.matchAll(TAG_ATTR_RE)) {
      const ref = (match[1] ?? match[2] ?? '').trim();
      if (!ref) continue;
      try {
        const resolved = new URL(ref, scopeUrl);
        if (resolved.origin === scopeOrigin && STARTUP_ASSET_RE.test(resolved.pathname)) {
          paths.add(resolved.pathname);
        }
      } catch {
        // Ignore malformed attribute values.
      }
    }
    return [...paths];
  }

  function buildCachedPathSet(requests) {
    const paths = new Set();
    for (const req of requests) {
      try {
        paths.add(new URL(req.url).pathname);
      } catch {
        // Ignore malformed cache keys.
      }
    }
    return paths;
  }

  async function hasMissingIndexAssets(cache, indexRequest, scopeUrl, cachedPaths) {
    const resp = await cache.match(indexRequest);
    if (!resp) return true;
    const html = await resp.clone().text();
    if (html.length === 0) return true;
    const startupPaths = extractStartupPaths(html, scopeUrl);
    return startupPaths.some((assetPath) => !cachedPaths.has(assetPath));
  }

  async function hasCorruptedCachedAsset(cache, requests) {
    for (const req of requests) {
      if (!ASSET_EXT_RE.test(req.url)) continue;
      const resp = await cache.match(req);
      if (await isResponseCorrupted(req.url, resp)) return true;
    }
    return false;
  }

  async function hasBrokenIndex(cache, requests, scopeUrl) {
    const expectedPath = `${new URL(scopeUrl).pathname}index.html`;
    const indexReq = requests.find((req) => new URL(req.url).pathname === expectedPath);
    if (!indexReq) return false;
    return hasMissingIndexAssets(cache, indexReq, scopeUrl, buildCachedPathSet(requests));
  }

  async function isPrecacheCorrupted(cacheName, scopeUrl, openRawCache) {
    const cache = await openRawCache(cacheName);
    const requests = await cache.keys();
    if (await hasCorruptedCachedAsset(cache, requests)) return true;
    return hasBrokenIndex(cache, requests, scopeUrl);
  }

  async function inspectCacheIfPresent(existing, cacheName, scopeUrl, openRawCache) {
    if (!existing.has(cacheName)) return false;
    return isPrecacheCorrupted(cacheName, scopeUrl, openRawCache);
  }

  async function inspectOwnPrecachesReadOnly(scopeUrl, openRawCache) {
    const existing = new Set(await caches.keys());
    const legacyBroken = await inspectCacheIfPresent(existing, `${LEGACY_PRECACHE_PREFIX}${scopeUrl}`, scopeUrl, openRawCache);
    const currentBroken = await inspectCacheIfPresent(existing, `${CURRENT_PRECACHE_PREFIX}${scopeUrl}`, scopeUrl, openRawCache);
    return legacyBroken || currentBroken;
  }

  function resolveRequestUrl(input) {
    if (typeof input === 'string') return input;
    return input && typeof input.url === 'string' ? input.url : '';
  }

  function createInstallEventProxy(event, workboxPromises) {
    return new Proxy(event, {
      get(target, prop) {
        if (prop === 'waitUntil') {
          return (promise) => {
            workboxPromises.push(Promise.resolve(promise));
          };
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  }

  function runSerializedInstall(event, listener, ctx) {
    const workboxPromises = [];
    const origWaitUntil = event.waitUntil.bind(event);
    const proxyEvent = createInstallEventProxy(event, workboxPromises);

    ctx.setInstallPhase(true);
    origWaitUntil(
      (async () => {
        // Stage 1: strictly read-only inspection before Workbox starts precaching.
        const hadCorruptedPrecache = await inspectOwnPrecachesReadOnly(ctx.scopeUrl, ctx.nativeOpen);
        // Stage 2: run Workbox precache install (with fail-closed fetch guard and caches.match corrupted-hit miss validation).
        listener.call(self, proxyEvent);
        await Promise.all(workboxPromises);
        // Stage 3: verify every required entry in the new precache exists and passes validation before succeeding.
        if (await isPrecacheCorrupted(ctx.currentName, ctx.scopeUrl, ctx.nativeOpen)) {
          throw new Error('Post-install precache integrity validation failed');
        }
        // Stage 4: conditionally activate only after full installation qualification succeeds.
        if (hadCorruptedPrecache) {
          await self.skipWaiting();
        }
      })(),
    );
  }

  function installIntegrityHandlers() {
    const scopeUrl = normalizeScope(self.registration.scope);
    const currentName = `${CURRENT_PRECACHE_PREFIX}${scopeUrl}`;
    const legacyName = `${LEGACY_PRECACHE_PREFIX}${scopeUrl}`;
    const nativeFetch = self.fetch.bind(self);
    const nativeOpen = caches.open.bind(caches);
    const nativeMatch = caches.match.bind(caches);
    const rawAddEventListener = self.addEventListener.bind(self);
    let installPhase = false;
    let wrappedInstall = false;
    const isInstalling = () => installPhase || self.serviceWorker?.state === 'installing';

    // Workbox PrecacheStrategy calls caches.match(req, { cacheName }) during install; treat corrupted hits as misses without deleting active entries.
    caches.match = async (request, options) => {
      const resp = await nativeMatch(request, options);
      if (!isInstalling() || !resp) return resp;
      if (options?.cacheName !== currentName) return resp;
      const url = resolveRequestUrl(request);
      if (!ASSET_EXT_RE.test(url)) return resp;
      return (await isResponseCorrupted(url, resp)) ? undefined : resp;
    };

    self.fetch = async (input, init) => {
      const response = await nativeFetch(input, init);
      if (!isInstalling()) return response;
      const url = resolveRequestUrl(input);
      if (!url.startsWith(scopeUrl) || !ASSET_EXT_RE.test(url)) return response;
      if (await isResponseCorrupted(url, response)) {
        throw new Error(`Refused corrupted precache response for ${url}`);
      }
      return response;
    };

    const installCtx = {
      scopeUrl,
      currentName,
      nativeOpen,
      setInstallPhase: (value) => { installPhase = value; },
    };

    // Serialize Workbox's install listener deterministically between read-only pre-scan and post-install qualification.
    self.addEventListener = (type, listener, options) => {
      if (type !== 'install' || wrappedInstall) {
        return rawAddEventListener(type, listener, options);
      }
      if (typeof listener !== 'function') {
        return rawAddEventListener(type, listener, options);
      }
      wrappedInstall = true;
      return rawAddEventListener(type, (event) => runSerializedInstall(event, listener, installCtx), options);
    };

    rawAddEventListener('activate', (event) => {
      installPhase = false;
      event.waitUntil(caches.delete(legacyName).catch(() => false));
    });
  }

  if (typeof self !== 'undefined' && self.registration && typeof caches !== 'undefined') {
    installIntegrityHandlers();
  }
})();
