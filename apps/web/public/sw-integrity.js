/* global self, caches, URL */
/* Service worker precache integrity guard and conditional self-heal for corrupted profiles (#210). */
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

  async function isResponseCorrupted(url, response) {
    if (!response || response.status !== 200) return false;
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

  async function scanCachedAssets(cache, requests, scrubCorrupted) {
    let corrupted = false;
    for (const req of requests) {
      if (!ASSET_EXT_RE.test(req.url)) continue;
      const resp = await cache.match(req);
      if (!(await isResponseCorrupted(req.url, resp))) continue;
      if (!scrubCorrupted) return true;
      corrupted = true;
      await cache.delete(req);
    }
    return corrupted;
  }

  async function checkIndexIntegrity(cache, requests, scopeUrl, scrubCorrupted) {
    const expectedPath = `${new URL(scopeUrl).pathname}index.html`;
    const indexReq = requests.find((req) => new URL(req.url).pathname === expectedPath);
    if (!indexReq) return false;
    const cachedPaths = buildCachedPathSet(requests);
    if (!(await hasMissingIndexAssets(cache, indexReq, scopeUrl, cachedPaths))) return false;
    if (scrubCorrupted) await cache.delete(indexReq);
    return true;
  }

  async function inspectPrecache(cacheName, scopeUrl, scrubCorrupted) {
    const cache = await caches.open(cacheName);
    const requests = await cache.keys();
    const assetCorrupted = await scanCachedAssets(cache, requests, scrubCorrupted);
    if (assetCorrupted && !scrubCorrupted) return true;
    const indexCorrupted = await checkIndexIntegrity(cache, requests, scopeUrl, scrubCorrupted);
    return assetCorrupted || indexCorrupted;
  }

  async function inspectCacheIfPresent(existing, cacheName, scopeUrl, scrubCorrupted) {
    if (!existing.has(cacheName)) return false;
    return inspectPrecache(cacheName, scopeUrl, scrubCorrupted);
  }

  async function inspectAndHealOwnPrecaches(scopeUrl) {
    const existing = new Set(await caches.keys());
    const legacyBroken = await inspectCacheIfPresent(existing, `${LEGACY_PRECACHE_PREFIX}${scopeUrl}`, scopeUrl, false);
    const currentBroken = await inspectCacheIfPresent(existing, `${CURRENT_PRECACHE_PREFIX}${scopeUrl}`, scopeUrl, true);
    return legacyBroken || currentBroken;
  }

  function resolveRequestUrl(input) {
    if (typeof input === 'string') return input;
    return input && typeof input.url === 'string' ? input.url : '';
  }

  function installIntegrityHandlers() {
    const scopeUrl = normalizeScope(self.registration.scope);
    const nativeFetch = self.fetch.bind(self);
    let installPhase = false;

    // Fail closed throughout SW install if CDN/Origin serves a 0-byte or HTML-error asset.
    self.fetch = async (input, init) => {
      const response = await nativeFetch(input, init);
      const isInstalling = installPhase || self.serviceWorker?.state === 'installing';
      if (!isInstalling) return response;
      const url = resolveRequestUrl(input);
      if (!url.startsWith(scopeUrl) || !ASSET_EXT_RE.test(url)) return response;
      if (await isResponseCorrupted(url, response)) {
        throw new Error(`Refused corrupted precache response for ${url}`);
      }
      return response;
    };

    self.addEventListener('install', (event) => {
      installPhase = true;
      event.waitUntil(
        (async () => {
          const hadCorruptedPrecache = await inspectAndHealOwnPrecaches(scopeUrl);
          // Only bypass waiting when the active profile's own precache is proven corrupted.
          if (hadCorruptedPrecache) {
            await self.skipWaiting();
          }
        })(),
      );
    });

    self.addEventListener('activate', (event) => {
      installPhase = false;
      const legacyName = `${LEGACY_PRECACHE_PREFIX}${scopeUrl}`;
      event.waitUntil(caches.delete(legacyName).catch(() => false));
    });
  }

  if (typeof self !== 'undefined' && self.registration && typeof caches !== 'undefined') {
    installIntegrityHandlers();
  }
})();
