import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect, test, type Page } from '@playwright/test';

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

type ServerMode = 'legacy-corrupted' | 'repaired-v1' | 'repaired-v2' | 'future-corrupted';

function createLegacySw(repairedSw: string): string {
  // Simulate pre-#210 SW: legacy workbox-precache-v2 cache name, no sw-integrity.js, no skipWaiting.
  return repairedSw
    .replace('importScripts("sw-integrity.js"),', '')
    .replace('importScripts("sw-integrity.js");', '')
    .replace(/[a-zA-Z_$][\w$]*\.setCacheNameDetails\(\{prefix:"disinfodesk-v2"\}\),?/, '')
    .replace(/\{url:"assets\/theme-bootstrap\.js",revision:"[^"]+"\}/, '{url:"assets/theme-bootstrap.js",revision:null}');
}

function createFutureCorruptedSw(repairedSw: string): string {
  // Simulate a new deployment whose newly hashed models chunk returns HTTP 200 0 bytes from CDN.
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

function handleStaticRequest(mode: ServerMode, req: http.IncomingMessage, res: http.ServerResponse): void {
  const rel = resolveRelativePath(req.url);
  if (serveSyntheticOverride(mode, rel, res)) return;

  const filePath = path.join(DIST_DIR, rel);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const rawBody = fs.readFileSync(filePath);
  const body = rel === 'sw.js' ? transformSwPayload(mode, rawBody) : rawBody;
  const contentType = MIME[path.extname(filePath)] || 'application/octet-stream';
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

async function isLegacyModelsZeroBytes(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    const legacyKey = (await caches.keys()).find((k) => k.startsWith('workbox-precache-v2-'));
    if (!legacyKey) return false;
    const c = await caches.open(legacyKey);
    const req = (await c.keys()).find((r) => /\/assets\/models-.*\.js/.test(r.url));
    const resp = req ? await c.match(req) : null;
    return Boolean(resp && (await resp.clone().arrayBuffer()).byteLength === 0);
  });
}

async function triggerUpdateAndExpectRejection(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    await reg.update().catch(() => undefined);
    const worker = reg.installing;
    if (!worker) return true;
    return new Promise<boolean>((resolve) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant') resolve(true);
        else if (worker.state === 'installed' || worker.state === 'activated') resolve(false);
      });
    });
  });
}

test.describe('Persistent-Profile SW Update & Corruption Recovery (#210)', () => {
  test.skip(!fs.existsSync(path.join(DIST_DIR, 'sw.js')), 'Requires built apps/web/dist with generated sw.js');

  test('heals a persistent profile poisoned by a 0-byte legacy precache while preserving user data and foreign caches', async () => {
    test.slow();
    const srv = await startMultiVersionServer();
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-sw-heal-'));
    try {
      const ctx = await chromium.launchPersistentContext(profileDir, { headless: true });
      const page = ctx.pages()[0] || (await ctx.newPage());

      await page.goto(srv.url, { waitUntil: 'load' });
      await page.evaluate(async (base) => {
        localStorage.setItem('disinfodesk:appearance-preference', 'light');
        localStorage.setItem('other-project', 'keep');
        await (await caches.open('other-project-cache')).put('/OtherApp/data.json', new Response('keep'));
        await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
        await navigator.serviceWorker.ready;
      }, BASE_PATH);

      expect(await isLegacyModelsZeroBytes(page)).toBe(true);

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

      const preserved = await page.evaluate(async () => ({
        appearance: localStorage.getItem('disinfodesk:appearance-preference'),
        foreignStorage: localStorage.getItem('other-project'),
        foreignCache: await caches.has('other-project-cache'),
        recoveryCount: document.querySelectorAll('[data-boot-recovery="true"]').length,
      }));
      expect(errors).toEqual([]);
      expect(preserved).toEqual({
        appearance: 'light',
        foreignStorage: 'keep',
        foreignCache: true,
        recoveryCount: 0,
      });
      await ctx.close();
    } finally {
      await srv.close();
      fs.rmSync(profileDir, { recursive: true, force: true });
    }
  });

  test('keeps new versions waiting on healthy profiles (D-7) and fails closed on future 0-byte deployments', async () => {
    const srv = await startMultiVersionServer();
    srv.setMode('repaired-v1');
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-sw-healthy-'));
    try {
      const ctx = await chromium.launchPersistentContext(profileDir, { headless: true });
      const page = ctx.pages()[0] || (await ctx.newPage());

      await page.goto(srv.url, { waitUntil: 'networkidle' });
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await page.reload({ waitUntil: 'networkidle' });

      srv.setMode('repaired-v2');
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      });
      await expect
        .poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting)), { timeout: 15000 })
        .toBe(true);

      srv.setMode('future-corrupted');
      expect(await triggerUpdateAndExpectRejection(page)).toBe(true);
      await ctx.close();
    } finally {
      await srv.close();
      fs.rmSync(profileDir, { recursive: true, force: true });
    }
  });
});
