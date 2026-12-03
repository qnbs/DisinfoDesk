// Stages apps/web/dist under apps/web/.lighthouse/DisinfoDesk so Lighthouse CI serves it at its base path.
// Usage: node scripts/ci/stage-lighthouse.mjs [dist]
/* global console */
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const distDir = process.argv[2] ?? 'apps/web/dist';
const stageRoot = 'apps/web/.lighthouse';
const targetDir = join(stageRoot, 'DisinfoDesk');

const html = readFileSync(join(distDir, 'index.html'), 'utf8');
const baseMatch = html.match(/(?:src|href)="(\/[^"]+\.js)"/);
if (!baseMatch || !baseMatch[1].startsWith('/DisinfoDesk/')) {
  throw new Error(`unexpected base path in ${join(distDir, 'index.html')}: ${baseMatch?.[1] ?? 'none'}`);
}

rmSync(stageRoot, { recursive: true, force: true });
mkdirSync(stageRoot, { recursive: true });
cpSync(distDir, targetDir, { recursive: true });
console.log(`ok: staged ${distDir} -> ${targetDir}`);
