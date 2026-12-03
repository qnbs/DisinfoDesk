// Checks what a first visit downloads. Usage: node scripts/ci/check-bundle.mjs [dist]
/* global console */
import { Buffer } from 'node:buffer';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import process from 'node:process';

/** Needed for single functions only; the start of the app must not load them. */
const NOT_AT_START = ['vendor-ai', 'vendor-charts', 'vendor-pdf'];
/** Bytes of JavaScript at the start, before compression: 1,045,778 measured on 2026-12-01, plus 10 %. */
const MAX_START_BYTES = 1_150_000;

const dist = process.argv[2] ?? 'apps/web/dist';
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const assets = join(dist, 'assets');
const chunks = new Map(readdirSync(assets).filter((file) => file.endsWith('.js')).map((file) => [file, readFileSync(join(assets, file), 'utf8')]));

/** Static imports only; import() starts with a parenthesis. */
const importsOf = (code) => [...code.matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)].map(([, file]) => file);

const start = new Set();
const queue = [...html.matchAll(/(?:src|href)="[^"]*\/([^"/]+\.js)"/g)].map(([, file]) => file).filter((file) => chunks.has(file));
if (queue.length === 0) throw new Error(`no scripts found in ${join(dist, 'index.html')}`);
while (queue.length > 0) {
  const file = queue.pop();
  if (start.has(file)) continue;
  start.add(file);
  queue.push(...importsOf(chunks.get(file) ?? ''));
}

/** Warn (without failing) once startup JS reaches this fraction of MAX_START_BYTES. */
const parsedWarnRatio = Number(process.env.BUNDLE_WARN_RATIO ?? '0.95');
const WARN_RATIO = Number.isFinite(parsedWarnRatio) && parsedWarnRatio > 0 && parsedWarnRatio <= 1 ? parsedWarnRatio : 0.95;

const bytes = [...start].reduce((sum, file) => sum + Buffer.byteLength(chunks.get(file) ?? ''), 0);
const headroom = MAX_START_BYTES - bytes;
const ratio = bytes / MAX_START_BYTES;
for (const file of [...start].sort()) console.log(`${String(Buffer.byteLength(chunks.get(file) ?? '')).padStart(8)} ${file}`);
console.log(
  `${String(bytes).padStart(8)} total of ${start.size} scripts at the start (limit ${MAX_START_BYTES}, ${(ratio * 100).toFixed(1)}%, headroom ${headroom} bytes)`,
);

const forbidden = [...start].filter((file) => NOT_AT_START.some((name) => basename(file).startsWith(`${name}-`)));
if (forbidden.length > 0) console.error(`FAIL: loaded at the start: ${forbidden.join(', ')}`);
const tooLarge = bytes > MAX_START_BYTES;
if (tooLarge) console.error(`FAIL: ${bytes} bytes exceed the limit of ${MAX_START_BYTES}`);
else if (ratio >= WARN_RATIO) {
  const msg = `Start bundle reached ${(ratio * 100).toFixed(1)}% of limit (${bytes}/${MAX_START_BYTES} bytes, headroom ${headroom} bytes, warn threshold ${(WARN_RATIO * 100).toFixed(0)}%)`;
  console.warn(process.env.GITHUB_ACTIONS ? `::warning::${msg}` : `WARN: ${msg}`);
}
process.exitCode = forbidden.length > 0 || tooLarge ? 1 : 0;
