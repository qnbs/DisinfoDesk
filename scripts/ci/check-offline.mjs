// Checks that a web build works offline: every file of the app is in the precache of its service worker.
// A dependency of workbox can break silently; the build succeeds and caches nothing.
// Usage: node scripts/ci/check-offline.mjs <dist>...   (web targets only, the desktop app has no service worker)
/* global console */
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import process from 'node:process';

const FOLDERS = ['assets', 'icons', 'licenses'];

function missingFiles(dist) {
  const worker = readFileSync(join(dist, 'sw.js'), 'utf8');
  const precached = new Set([...worker.matchAll(/url:\s*["'](?:\.\/)?([^"']+)["']/g)].map(([, url]) => url));
  const files = FOLDERS.flatMap((folder) =>
    readdirSync(join(dist, folder), { recursive: true }).map((file) => `${folder}/${String(file).split(sep).join('/')}`));
  return ['index.html', ...files].filter((file) => !precached.has(file));
}

const targets = process.argv.slice(2);
if (targets.length === 0) throw new Error('Usage: check-offline.mjs <dist>...');
for (const dist of targets) {
  const missing = missingFiles(dist);
  console.log(missing.length === 0 ? `ok: ${dist} works offline` : `FAIL: ${dist} lacks offline: ${missing.join(', ')}`);
  if (missing.length > 0) process.exitCode = 1;
}
