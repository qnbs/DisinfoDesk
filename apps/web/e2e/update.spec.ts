/** A new version must wait for the reader, in every tab (D-7, #210). Uses a server whose files can change. */
import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

const DIST = join(import.meta.dirname, '../dist');
const BASE = '/DisinfoDesk/';
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain',
};

let server: Server;
let origin: string;
/** Any change of its bytes makes the service worker a new version. */
let version = 1;

test.skip(!!process.env.E2E_BASE_URL, 'needs the local build');

test.beforeAll(async () => {
  server = createServer(async ({ url = '/' }, response) => {
    const path = normalize(decodeURIComponent(url.split('?')[0])).slice(BASE.length) || 'index.html';
    try {
      let body: Buffer | string = await readFile(join(DIST, path));
      if (path === 'sw.js') body = `${body.toString()}\n// version ${version}`;
      response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  origin = `http://localhost:${(server.address() as { port: number }).port}`;
});

test.afterAll(() => new Promise((resolve) => {
  server.closeAllConnections();
  server.close(resolve);
}));

async function open(page: Page) {
  await page.goto(origin + BASE);
  await dismissOnboarding(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  // Lost by a reload.
  await page.evaluate(() => Object.assign(window, { unsaved: true }));
}

const isUntouched = (page: Page) => page.evaluate(() => 'unsaved' in window);
const notice = (page: Page) => page.getByRole('status').filter({ has: page.getByRole('button', { name: /Jetzt neu laden|Reload now/ }) });

test('a new version waits for consent, and does not reload other tabs', async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()];
  await open(first);
  await open(second);
  // The first installation is no update.
  await expect(notice(first)).toHaveCount(0);

  version += 1;
  await first.evaluate(async () => (await navigator.serviceWorker.ready).update());
  await expect(notice(first)).toContainText(/neue Version|new version/);
  await expect(notice(second)).toContainText(/neue Version|new version/);
  expect(await isUntouched(first)).toBe(true);

  await notice(first).getByRole('button', { name: /Jetzt neu laden|Reload now/ }).click();
  await expect.poll(() => isUntouched(first).catch(() => true)).toBe(false);
  await expect(notice(second)).toContainText(/anderen Tab|another tab/);
  expect(await isUntouched(second)).toBe(true);
  // The reloaded tab runs the new version, and nothing waits any more.
  await expect(notice(first)).toHaveCount(0);
  expect(await first.evaluate(async () => (await navigator.serviceWorker.ready).waiting)).toBeNull();
});
