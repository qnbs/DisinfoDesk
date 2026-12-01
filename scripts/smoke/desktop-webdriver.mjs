// Starts the built desktop binary through tauri-driver and checks that the app really runs.
// Usage: xvfb-run -a node scripts/smoke/desktop-webdriver.mjs <path-to-binary>
/* global console, fetch */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';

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

async function until(label, probe, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    last = await probe().catch((error) => ({ failed: error.message }));
    if (last && !last.failed) return last;
    await sleep(500);
  }
  throw new Error(`Timed out: ${label} (last: ${JSON.stringify(last)})`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`ok: ${message}`);
}

function screenshot(name) {
  mkdirSync('desktop-smoke', { recursive: true });
  spawnSync('import', ['-window', 'root', `desktop-smoke/${name}.png`]);
}

async function withSession(name, run) {
  const { sessionId } = await until('session', () =>
    call('POST', '/session', { capabilities: { alwaysMatch: { 'tauri:options': { application } } } }));
  const execute = (kind, code, args = []) =>
    call('POST', `/session/${sessionId}/execute/${kind}`, { script: code, args });
  const script = (code) => execute('sync', code);
  script.async = (code, args) => execute('async', code, args);
  try {
    await run(script);
  } finally {
    screenshot(name);
    await call('DELETE', `/session/${sessionId}`);
  }
}

// One onboarding interaction. The routes stay empty until age and privacy are accepted.
const ONBOARDING_STEP = `
  const dialog = document.querySelector('[role="dialog"], dialog[open]');
  if (!dialog) return 'none';
  const box = dialog.querySelector('input[type="checkbox"]');
  if (box && !box.checked) { box.click(); return 'checkbox'; }
  const label = /weiter|next|start|los|begin|init|verstanden|got it/i;
  const button = [...dialog.querySelectorAll('button')].find((el) => !el.disabled && label.test(el.textContent));
  if (button) button.click();
  return button ? 'button' : 'waiting';`;
// True once the settings record has been written after the given time.
const STORED_SINCE = `
  const [since, done] = arguments;
  const open = indexedDB.open('DisinfoDesk_Vault');
  open.onerror = () => done(false);
  open.onsuccess = () => {
    const read = open.result.transaction(['app_state']).objectStore('app_state').get('persist:root_settings');
    read.onerror = () => done(false);
    read.onsuccess = () => { open.result.close(); done((read.result?.timestamp ?? 0) >= since); };
  };`;
const HEADING = "return document.querySelector('#main-content h1')?.textContent ?? ''";

async function completeOnboarding(script) {
  let sawDialog = false;
  await until('onboarding completed', async () => {
    const step = await script(ONBOARDING_STEP);
    sawDialog ||= step !== 'none';
    return sawDialog && step === 'none' && (await script(HEADING));
  }, 90_000);
}

async function checkFirstStart(script) {
  await until('app renders', () => script("return document.querySelector('#root')?.childElementCount > 0"));
  assert(true, 'the app renders into #root');

  const assets = await script(
    "return [...document.querySelectorAll('script[src],link[rel=stylesheet]')]" +
    ".map((el) => new URL(el.src || el.href)).filter((url) => url.origin === location.origin).map((url) => url.pathname)",
  );
  assert(assets.length > 1, `entry assets are referenced (${assets.length})`);
  assert(assets.every((path) => path.startsWith('/assets/')), 'assets use the root base path');
  assert(await script("return getComputedStyle(document.body).margin === '0px'"), 'the stylesheet is applied');

  const consentGivenAt = Date.now();
  await completeOnboarding(script);
  assert(true, 'onboarding can be completed and the guarded content appears');

  const headings = [await script(HEADING)];
  for (const route of ['archive', 'media', 'authors', 'settings', 'help']) {
    const previous = headings.at(-1);
    await script(`location.hash = '#/${route}'`);
    headings.push(await until(`route ${route}`, async () => {
      const heading = await script(HEADING);
      return heading !== previous && heading;
    }));
    assert(true, `route ${route} renders "${headings.at(-1)}"`);
  }
  assert(new Set(headings).size === headings.length, 'every route has its own heading');
  await until('settings are stored', () => script.async(STORED_SINCE, [consentGivenAt]));
}

async function checkRestart(script) {
  await until('content after restart', () => script(HEADING));
  assert((await script("return !!document.querySelector('[role=\"dialog\"] input[type=\"checkbox\"]')")) === false,
    'the second start keeps the stored consent and shows content');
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
