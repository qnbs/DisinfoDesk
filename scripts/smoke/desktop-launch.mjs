// Starts a desktop binary and checks that it keeps running. Used where no WebDriver exists.
// This proves that the package starts, not that its pages render.
// Usage: node scripts/smoke/desktop-launch.mjs <path-to-binary>
/* global console */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';

const SECONDS_TO_SURVIVE = 20;
const app = spawn(process.argv[2], [], { stdio: 'inherit' });
let ended = null;
app.on('error', (error) => { ended = error.message; });
app.on('exit', (code, signal) => { ended ??= `exit ${code ?? signal}`; });

for (let second = 0; second < SECONDS_TO_SURVIVE && ended === null; second += 1) await sleep(1000);

mkdirSync('desktop-smoke', { recursive: true });
const screenshot = process.platform === 'darwin'
  ? ['screencapture', ['-x', 'desktop-smoke/launch.png']]
  : ['import', ['-window', 'root', 'desktop-smoke/launch.png']];
spawnSync(...screenshot);

if (ended === null) {
  console.log(`ok: still running after ${SECONDS_TO_SURVIVE} s`);
  app.kill();
} else {
  console.error(`FAIL: the app ended early (${ended})`);
  process.exitCode = 1;
}
