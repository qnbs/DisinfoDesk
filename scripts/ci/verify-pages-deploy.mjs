// Verifies that a live GitHub Pages deployment serves non-empty index.html, sw.js, and startup assets.
// Usage: node scripts/ci/verify-pages-deploy.mjs --url https://qnbs.github.io/DisinfoDesk/ [--retries 5] [--delay-ms 15000]
import { Buffer } from 'node:buffer';
import { resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, URL } from 'node:url';
import { parseArgs } from 'node:util';

const DEFAULT_RETRIES = 5;
const DEFAULT_DELAY_MS = 15000;
const ASSET_TAG_RE = /<(script|link)\b([^>]*)>/gi;
const ATTR_RE = /\b(rel|src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const INLINE_SCHEME_RE = /^(?:data|blob):/i;
const ROOT_MOUNT_RE = /\bid=(?:"root"|'root')/;
const HTML_DOC_RE = /^<(?:!doctype|html)\b/i;
const STARTUP_LINK_RELS = new Set(['stylesheet', 'modulepreload']);
const TRACKED_ATTRS = new Set(['rel', 'src', 'href']);

/**
 * Extracts `rel`, `src`, and `href` attributes from a tag attribute slice.
 * @param {string} rawAttrs
 * @returns {{ rel: string; src: string; href: string }}
 */
function parseTagAttrs(rawAttrs) {
  const attrs = { rel: '', src: '', href: '' };
  for (const match of rawAttrs.matchAll(ATTR_RE)) {
    const name = match[1].toLowerCase();
    const value = (match[2] ?? match[3] ?? '').trim();
    if (TRACKED_ATTRS.has(name)) {
      attrs[name] = value;
    }
  }
  return attrs;
}

/**
 * Resolves a candidate relative or absolute URL when it shares the deployment origin.
 * @param {string} candidate
 * @param {URL} base
 * @returns {string | null}
 */
function resolveSameOrigin(candidate, base) {
  if (!candidate) return null;
  if (INLINE_SCHEME_RE.test(candidate)) return null;
  try {
    const resolved = new URL(candidate, base);
    return resolved.origin === base.origin ? resolved.href : null;
  } catch {
    return null;
  }
}

/**
 * Picks the asset reference attribute from a `<script>` or `<link>` tag.
 * @param {string} tag
 * @param {{ rel: string; src: string; href: string }} attrs
 * @returns {string}
 */
function pickAssetRef(tag, attrs) {
  if (tag === 'script') return attrs.src;
  return STARTUP_LINK_RELS.has(attrs.rel.toLowerCase()) ? attrs.href : '';
}

/**
 * Extracts all same-origin startup script/stylesheet URLs plus `sw.js` from served HTML.
 * @param {string} html
 * @param {string} baseUrl
 * @returns {string[]}
 */
export function extractStartupAssetUrls(html, baseUrl) {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const base = new URL(normalizedBase);
  const urls = new Set();

  for (const match of html.matchAll(ASSET_TAG_RE)) {
    const attrs = parseTagAttrs(match[2]);
    const resolved = resolveSameOrigin(pickAssetRef(match[1].toLowerCase(), attrs), base);
    if (resolved) urls.add(resolved);
  }

  urls.add(new URL('sw.js', base).href);
  return [...urls];
}

/**
 * Validates that an HTTP 200 payload is non-empty and matches its expected asset type.
 * @param {string} assetUrl
 * @param {string} body
 * @param {'html' | 'asset'} kind
 * @returns {string | null} Error message or null when valid.
 */
export function validatePayload(assetUrl, body, kind) {
  if (body.length === 0) {
    return `Empty 0-byte payload for ${assetUrl}`;
  }
  if (kind === 'html') {
    return ROOT_MOUNT_RE.test(body) ? null : `Served HTML missing #root mount element for ${assetUrl}`;
  }
  const head = body.slice(0, 256).trimStart();
  return HTML_DOC_RE.test(head) ? `Served HTML error document instead of asset for ${assetUrl}` : null;
}

/**
 * Builds a structured failure record from an asset check result.
 * @param {{ url: string; status: number; bytes: number; etag: string | null; error: string }} result
 */
function toFailureRecord(result) {
  return {
    url: result.url,
    status: result.status,
    bytes: result.bytes,
    etag: result.etag,
    error: result.error,
  };
}

/**
 * Reads a response body as text while converting mid-stream failures into a failed check record.
 * @param {Response} response
 * @param {string} targetUrl
 * @param {string | null} etag
 */
async function readResponseBody(response, targetUrl, etag) {
  try {
    return { body: await response.text(), failure: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      body: '',
      failure: {
        url: targetUrl,
        status: response.status,
        bytes: 0,
        etag,
        error: `Body read error: ${message}`,
        body: '',
      },
    };
  }
}

/**
 * Fetches one URL and validates status and payload integrity.
 * @param {string} targetUrl
 * @param {'html' | 'asset'} kind
 * @param {typeof fetch} fetchImpl
 */
async function checkOneUrl(targetUrl, kind, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(targetUrl, {
      headers: { 'cache-control': 'no-cache' },
      redirect: 'follow',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { url: targetUrl, status: 0, bytes: 0, etag: null, error: `Network error: ${message}`, body: '' };
  }

  const etag = response.headers.get('etag');
  if (response.status !== 200) {
    return { url: targetUrl, status: response.status, bytes: 0, etag, error: `Expected HTTP 200, received ${response.status}`, body: '' };
  }

  const read = await readResponseBody(response, targetUrl, etag);
  if (read.failure) return read.failure;

  const bytes = Buffer.byteLength(read.body, 'utf8');
  return { url: targetUrl, status: 200, bytes, etag, error: validatePayload(targetUrl, read.body, kind), body: read.body };
}

/**
 * Runs a single full pass checking `index.html`, extracted startup assets, and `sw.js`.
 * @param {string} url
 * @param {typeof fetch} fetchImpl
 */
async function runSinglePass(url, fetchImpl) {
  const indexCheck = await checkOneUrl(url, 'html', fetchImpl);
  if (indexCheck.error) {
    return { ok: false, checkedAssets: 1, failures: [toFailureRecord(indexCheck)] };
  }

  const assetUrls = extractStartupAssetUrls(indexCheck.body, url);
  if (assetUrls.length < 2) {
    return {
      ok: false,
      checkedAssets: 1,
      failures: [toFailureRecord({ ...indexCheck, error: 'No startup script/stylesheet assets found in index.html' })],
    };
  }

  const failures = [];
  for (const assetUrl of assetUrls) {
    const check = await checkOneUrl(assetUrl, 'asset', fetchImpl);
    if (check.error) failures.push(toFailureRecord(check));
  }

  return { ok: failures.length === 0, checkedAssets: 1 + assetUrls.length, failures };
}

/**
 * Verifies a live Pages deployment with bounded retries for CDN propagation.
 * @param {{ url: string; fetchImpl?: typeof fetch; retries?: number; delayMs?: number; waitImpl?: (ms: number) => Promise<void> }} options
 */
export async function verifyPagesDeployment({
  url,
  fetchImpl = globalThis.fetch,
  retries = DEFAULT_RETRIES,
  delayMs = DEFAULT_DELAY_MS,
  waitImpl = sleep,
}) {
  const maxAttempts = Math.max(1, retries);
  let lastResult = { ok: false, checkedAssets: 0, failures: [] };

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    lastResult = await runSinglePass(url, fetchImpl);
    if (lastResult.ok) return { ok: true, url, attempt, ...lastResult };
    if (attempt < maxAttempts) await waitImpl(delayMs);
  }

  return { ok: false, url, attempt: maxAttempts, ...lastResult };
}

/**
 * Parses a positive integer CLI option with fallback.
 * @param {string | undefined} raw
 * @param {number} fallback
 * @returns {number}
 */
function parseIntOption(raw, fallback) {
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * CLI entrypoint.
 * @param {string[]} argv
 */
async function main(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      url: { type: 'string' },
      retries: { type: 'string', default: String(DEFAULT_RETRIES) },
      'delay-ms': { type: 'string', default: String(DEFAULT_DELAY_MS) },
    },
    strict: true,
  });

  if (!values.url) {
    process.stderr.write('Usage: node scripts/ci/verify-pages-deploy.mjs --url <pages-url>\n');
    process.exitCode = 2;
    return;
  }

  const receipt = await verifyPagesDeployment({
    url: values.url,
    retries: parseIntOption(values.retries, DEFAULT_RETRIES),
    delayMs: parseIntOption(values['delay-ms'], DEFAULT_DELAY_MS),
  });

  process.stdout.write(`${JSON.stringify(receipt, null, 2)}\n`);
  if (!receipt.ok) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
