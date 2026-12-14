import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test';

const SPEC_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(SPEC_DIR, '../dist');
const BASE_PATH = '/DisinfoDesk/';
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

type ServerMode = 'legacy-corrupted' | 'repaired-v1' | 'repaired-v2' | 'repaired-v3' | 'future-corrupted';

function createLegacySw(repairedSw: string): string {
  return repairedSw
    .replace('importScripts("sw-integrity.js"),', '')
    .replace('importScripts("sw-integrity.js");', '')
    .replace(/[a-zA-Z_$][\w$]*\.setCacheNameDetails\(\{prefix:"disinfodesk-v2"\}\),?/, '')
    .replace(/\{url:"assets\/theme-bootstrap\.js",revision:"[^"]+"\}/, '{url:"assets/theme-bootstrap.js",revision:null}');
}

function createFutureCorruptedSw(repairedSw: string): string {
  return `/* future-corrupted */\n${repairedSw.replace(/assets\/models-[^"]+\.js/, 'assets/models-CORRUPT0.js')}`;
}

function resolveRelativePath(rawUrl: string | undefined): string {
  const pathname = new URL(rawUrl || '/', 'http://127.0.0.1').pathname;
  const rel = pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length) : pathname.slice(1);
  return !rel || rel.endsWith('/') ? 'index.html' : rel;
}

function isCorruptedModelsRequest(mode: ServerMode, rel: string): boolean {
  if (!/^assets\/models-.*\.js$/.test(rel)) return false;
  return mode === 'legacy-corrupted' || mode === 'future-corrupted';
}

function serveSyntheticOverride(mode: ServerMode, rel: string, res: http.ServerResponse): boolean {
  if (mode === 'legacy-corrupted' && rel === 'assets/theme-bootstrap.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-cache' });
    res.end('document.documentElement.dataset.appearance="dark";');
    return true;
  }
  if (isCorruptedModelsRequest(mode, rel)) {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-cache' });
    res.end('');
    return true;
  }
  return false;
}

function transformSwPayload(mode: ServerMode, rawBody: Buffer): Buffer {
  const text = rawBody.toString('utf8');
  if (mode === 'legacy-corrupted') return Buffer.from(createLegacySw(text), 'utf8');
  if (mode === 'future-corrupted') return Buffer.from(createFutureCorruptedSw(text), 'utf8');
  return Buffer.from(`/* ${mode} */\n${text}`, 'utf8');
}

function readContainedDistFile(rel: string): Buffer | null {
  const resolved = path.resolve(DIST_DIR, rel);
  if (!resolved.startsWith(`${DIST_DIR}${path.sep}`)) return null;
  try {
    return fs.readFileSync(resolved);
  } catch {
    return null;
  }
}

function handleStaticRequest(mode: ServerMode, req: http.IncomingMessage, res: http.ServerResponse): void {
  const rel = resolveRelativePath(req.url);
  if (serveSyntheticOverride(mode, rel, res)) return;

  const rawBody = readContainedDistFile(rel);
  if (!rawBody) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const body = rel === 'sw.js' ? transformSwPayload(mode, rawBody) : rawBody;
  const contentType = MIME[path.extname(rel)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
  res.end(body);
}

async function startMultiVersionServer() {
  let mode: ServerMode = 'legacy-corrupted';
  const server = http.createServer((req, res) => handleStaticRequest(mode, req, res));

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    url: `http://127.0.0.1:${port}${BASE_PATH}`,
    setMode(next: ServerMode) {
      mode = next;
    },
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

async function seedVaultRecord(page: Page, id: string, summary: string): Promise<void> {
  await page.evaluate(
    ([recordId, recordSummary]) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('DisinfoDesk_Vault', 4);
        open.onerror = () => reject(open.error);
        open.onupgradeneeded = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains('analyses')) db.createObjectStore('analyses', { keyPath: 'id' });
        };
        open.onsuccess = () => {
          const tx = open.result.transaction('analyses', 'readwrite');
          tx.objectStore('analyses').put({ id: recordId, summary: recordSummary, timestamp: Date.now() });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [id, summary] as const,
  );
}

async function readVaultRecordSummary(page: Page, id: string): Promise<string | null> {
  return page.evaluate(
    (recordId) =>
      new Promise<string | null>((resolve) => {
        const open = indexedDB.open('DisinfoDesk_Vault');
        open.onerror = () => resolve(null);
        open.onsuccess = () => {
          if (!open.result.objectStoreNames.contains('analyses')) {
            open.result.close();
            resolve(null);
            return;
          }
          const read = open.result.transaction('analyses').objectStore('analyses').get(recordId);
          read.onerror = () => {
            open.result.close();
            resolve(null);
          };
          read.onsuccess = () => {
            open.result.close();
            resolve((read.result as { summary?: string } | undefined)?.summary ?? null);
          };
        };
      }),
    id,
  );
}

async function readCachedModelsByteLength(page: Page, cachePrefix: string): Promise<number> {
  return page.evaluate(async (prefix) => {
    const key = (await caches.keys()).find((k) => k.startsWith(prefix));
    if (!key) return -1;
    const c = await caches.open(key);
    const req = (await c.keys()).find((r) => /\/assets\/models-.*\.js/.test(r.url));
    const resp = req ? await c.match(req) : null;
    return resp ? (await resp.clone().arrayBuffer()).byteLength : -1;
  }, cachePrefix);
}

const OBSOLETE_CHUNK_NAME = 'obsolete-OLD12345.js';

async function poisonCurrentPrecache(page: Page): Promise<boolean> {
  const obsoletePath = `${BASE_PATH}assets/${OBSOLETE_CHUNK_NAME}`;
  return page.evaluate(async (obsoleteAssetPath) => {
    const key = (await caches.keys()).find((k) => k.startsWith('disinfodesk-v2-precache-v2-'));
    if (!key) return false;
    const c = await caches.open(key);
    const req = (await c.keys()).find((r) => /\/assets\/models-.*\.js/.test(r.url));
    if (!req) return false;
    const emptyHeaders = { 'content-type': 'application/javascript', 'content-length': '0' };
    await c.put(req, new Response('', { status: 200, headers: emptyHeaders }));
    await c.put(new URL(obsoleteAssetPath, location.origin).href, new Response('', { status: 200, headers: emptyHeaders }));
    return true;
  }, obsoletePath);
}

async function hasObsoleteChunkInCurrentPrecache(page: Page): Promise<boolean> {
  return page.evaluate(async (fragment) => {
    const key = (await caches.keys()).find((k) => k.startsWith('disinfodesk-v2-precache-v2-'));
    if (!key) return false;
    const c = await caches.open(key);
    return (await c.keys()).some((r) => r.url.includes(fragment));
  }, OBSOLETE_CHUNK_NAME);
}

async function observeSwUpdateOutcome(
  page: Page,
  waitForActivation = false,
): Promise<{ updateFound: boolean; finalState: string; updateError: string | null }> {
  return page.evaluate(async (awaitActivated) => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return { updateFound: false, finalState: 'no-registration', updateError: null };

    const terminalStates = new Set(awaitActivated ? ['redundant', 'activated'] : ['redundant', 'installed', 'activated']);
    return new Promise<{ updateFound: boolean; finalState: string; updateError: string | null }>((resolve) => {
      let settled = false;
      const finish = (result: { updateFound: boolean; finalState: string; updateError: string | null }) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };
      const checkState = (worker: ServiceWorker) => {
        if (terminalStates.has(worker.state)) finish({ updateFound: true, finalState: worker.state, updateError: null });
      };
      const onUpdateFound = () => {
        const worker = reg.installing;
        if (!worker) {
          finish({ updateFound: true, finalState: 'missing-installing', updateError: null });
          return;
        }
        checkState(worker);
        worker.addEventListener('statechange', () => checkState(worker));
      };

      reg.addEventListener('updatefound', onUpdateFound, { once: true });
      reg.update().catch((err: unknown) => {
        finish({ updateFound: false, finalState: 'update-rejected', updateError: String(err) });
      });
    });
  }, waitForActivation);
}

async function runWithPersistentProfile(
  initialMode: ServerMode,
  fn: (srv: Awaited<ReturnType<typeof startMultiVersionServer>>, ctx: BrowserContext, page: Page) => Promise<void>,
): Promise<void> {
  const srv = await startMultiVersionServer();
  srv.setMode(initialMode);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-sw-210-'));
  let ctx: BrowserContext | null = null;
  try {
    ctx = await chromium.launchPersistentContext(profileDir, { headless: true });
    const page = ctx.pages()[0] || (await ctx.newPage());
    await fn(srv, ctx, page);
  } finally {
    if (ctx) await ctx.close();
    await srv.close();
    fs.rmSync(profileDir, { recursive: true, force: true });
  }
}

test.describe('Persistent-Profile SW Update & Corruption Recovery (#210, #518)', () => {
  test.beforeAll(() => {
    if (!readContainedDistFile('sw.js')) {
      throw new Error(
        'Missing built apps/web/dist/sw.js. Run `pnpm run build` before executing sw-lifecycle-recovery.spec.ts.',
      );
    }
  });

  test('heals a persistent profile poisoned by a 0-byte legacy precache while preserving Vault IndexedDB, localStorage, and foreign caches', async () => {
    test.slow();
    await runWithPersistentProfile('legacy-corrupted', async (srv, _ctx, page) => {
      await page.goto(srv.url, { waitUntil: 'load' });
      await seedVaultRecord(page, 'vault-210-draft', 'Preserved user analysis draft');
      await page.evaluate(async (base) => {
        localStorage.setItem('disinfodesk:appearance-preference', 'light');
        localStorage.setItem('other-project', 'keep');
        await (await caches.open('other-project-cache')).put('/OtherApp/data.json', new Response('keep'));
        await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
        await navigator.serviceWorker.ready;
      }, BASE_PATH);

      expect(await readCachedModelsByteLength(page, 'workbox-precache-v2-')).toBe(0);

      // Repaired deployment goes live; worker activates conditionally, and subsequent reload boots cleanly.
      srv.setMode('repaired-v1');
      await page.reload({ waitUntil: 'load' });
      await expect
        .poll(
          () =>
            page.evaluate(async () => {
              const keys = await caches.keys();
              return keys.some((k) => k.startsWith('disinfodesk-v2-precache-v2-')) && !keys.some((k) => k.startsWith('workbox-precache-v2-'));
            }),
          { timeout: 15000 },
        )
        .toBe(true);

      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await page.reload({ waitUntil: 'networkidle' });
      await expect.poll(() => page.evaluate(() => document.getElementById('root')?.childElementCount ?? 0), { timeout: 15000 }).toBeGreaterThan(0);

      expect(errors).toEqual([]);
      expect(await readVaultRecordSummary(page, 'vault-210-draft')).toBe('Preserved user analysis draft');
      expect(
        await page.evaluate(async () => ({
          appearance: localStorage.getItem('disinfodesk:appearance-preference'),
          foreignStorage: localStorage.getItem('other-project'),
          foreignCache: await caches.has('other-project-cache'),
          recoveryCount: document.querySelectorAll('[data-boot-recovery="true"]').length,
        })),
      ).toEqual({
        appearance: 'light',
        foreignStorage: 'keep',
        foreignCache: true,
        recoveryCount: 0,
      });
    });
  });

  test('repairs subsequent corruption inside disinfodesk-v2 precache without cache-hit reuse and boots cleanly offline', async () => {
    test.slow();
    await runWithPersistentProfile('repaired-v1', async (srv, ctx, page) => {
      await page.goto(srv.url, { waitUntil: 'networkidle' });
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload({ waitUntil: 'networkidle' });

      // Corrupt both an unchanged hashed chunk (models-*.js) and an obsolete chunk absent from repaired-v2.
      expect(await poisonCurrentPrecache(page)).toBe(true);
      expect(await readCachedModelsByteLength(page, 'disinfodesk-v2-precache-v2-')).toBe(0);
      expect(await hasObsoleteChunkInCurrentPrecache(page)).toBe(true);

      // Update to repaired-v2: post-install validates only new manifest keys, activates cleanly, and Workbox activate prunes the obsolete key.
      srv.setMode('repaired-v2');
      expect(await observeSwUpdateOutcome(page, true)).toEqual({ updateFound: true, finalState: 'activated', updateError: null });
      expect(await readCachedModelsByteLength(page, 'disinfodesk-v2-precache-v2-')).toBeGreaterThan(0);
      expect(await hasObsoleteChunkInCurrentPrecache(page)).toBe(false);

      // Verify repaired precache boots cleanly even while completely offline.
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await ctx.setOffline(true);
      await page.reload({ waitUntil: 'load' });
      await expect.poll(() => page.evaluate(() => document.getElementById('root')?.childElementCount ?? 0), { timeout: 15000 }).toBeGreaterThan(0);
      expect(errors).toEqual([]);
    });
  });

  test('preserves parallel healthy tabs (D-7), positively rejects future 0-byte installs without damaging active caches, and accepts subsequent healthy updates', async () => {
    test.slow();
    await runWithPersistentProfile('repaired-v1', async (srv, ctx, tab1) => {
      await tab1.goto(srv.url, { waitUntil: 'networkidle' });
      await tab1.evaluate(() => navigator.serviceWorker.ready);
      await tab1.reload({ waitUntil: 'networkidle' });

      const tab2 = await ctx.newPage();
      await tab2.goto(srv.url, { waitUntil: 'networkidle' });
      await tab2.evaluate(() => {
        (window as unknown as { __unsavedDraft?: string }).__unsavedDraft = 'keep-me-intact';
      });

      // 1) Healthy update stays waiting (D-7): neither parallel tab reloads and unsaved draft remains intact.
      srv.setMode('repaired-v2');
      expect(await observeSwUpdateOutcome(tab1)).toEqual({ updateFound: true, finalState: 'installed', updateError: null });
      expect(await tab2.evaluate(() => (window as unknown as { __unsavedDraft?: string }).__unsavedDraft)).toBe('keep-me-intact');

      // 2) Future corrupted 0-byte deployment is positively rejected (redundant) without damaging active cache.
      srv.setMode('future-corrupted');
      expect(await observeSwUpdateOutcome(tab1)).toEqual({ updateFound: true, finalState: 'redundant', updateError: null });
      expect(await readCachedModelsByteLength(tab1, 'disinfodesk-v2-precache-v2-')).toBeGreaterThan(0);
      expect(await tab2.evaluate(() => (window as unknown as { __unsavedDraft?: string }).__unsavedDraft)).toBe('keep-me-intact');

      // 3) Subsequent healthy deployment still installs cleanly into waiting state.
      srv.setMode('repaired-v3');
      expect(await observeSwUpdateOutcome(tab1)).toEqual({ updateFound: true, finalState: 'installed', updateError: null });
    });
  });
});
