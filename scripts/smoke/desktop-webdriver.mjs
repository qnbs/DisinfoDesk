// Starts the built desktop binary through tauri-driver and checks that the app really runs.
// Usage: xvfb-run -a node scripts/smoke/desktop-webdriver.mjs <path-to-binary>
/* global console, fetch */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { checkFirstStart, checkRestart, until } from './desktop-checks.mjs';

const application = resolve(process.argv[2] ?? '');
const driver = spawn('tauri-driver', [], { stdio: 'inherit' });

async function call(method, path, body) {
  const response = await fetch(`http://127.0.0.1:4444${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const { value } = await response.json();
  if (!response.ok) throw new Error(`${method} ${path}: ${value?.error} ${value?.message}`);
  return value;
}

function screenshot(name) {
  mkdirSync('desktop-smoke', { recursive: true });
  spawnSync('import', ['-window', 'root', `desktop-smoke/${name}.png`]);
}

async function withSession(name, run) {
  // Retried only while the driver is still starting: a second request during a slow first
  // one would open a second session.
  const { sessionId } = await until('session', () =>
    call('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application } } } }),
  120_000, 110_000);
  // WebDriver transports source text; the callback is always the last argument.
  const inPage = (fn, arg = null) => call('POST', `/session/${sessionId}/execute/async`, {
    script: `const [arg, done] = arguments; Promise.resolve((${fn})(arg)).then(done, (e) => done({ failed: String(e) }));`,
    args: [arg],
  });
  try {
    await run(inPage);
  } finally {
    screenshot(name);
    await call('DELETE', `/session/${sessionId}`);
  }
}

try {
  await withSession('first-start', checkFirstStart);
  await withSession('restart', checkRestart);
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
} finally {
  driver.kill();
}
