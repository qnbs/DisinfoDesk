// Starts the built desktop binary through tauri-driver and checks that the app really runs.
// Usage: node scripts/smoke/desktop-webdriver.mjs <path-to-binary>   (tauri-driver on :4444)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const application = resolve(process.argv[2] ?? '');
const driverUrl = 'http://127.0.0.1:4444';
const driver = spawn('tauri-driver', [], { stdio: 'inherit' });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function call(method, path, body) {
  const response = await fetch(`${driverUrl}${path}`, {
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
    try {
      last = await probe();
      if (last) return last;
    } catch (error) {
      last = error.message;
    }
    await sleep(500);
  }
  throw new Error(`Timed out: ${label} (last: ${JSON.stringify(last)})`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`ok: ${message}`);
}

async function withSession(run) {
  const { sessionId } = await until('session', () =>
    call('POST', '/session', {
      capabilities: { alwaysMatch: { 'tauri:options': { application } } },
    }));
  const script = (code) => call('POST', `/session/${sessionId}/execute/sync`, { script: code, args: [] });
  try {
    await run(script);
  } finally {
    const screenshot = await call('GET', `/session/${sessionId}/screenshot`).catch(() => null);
    if (screenshot) {
      mkdirSync('desktop-smoke', { recursive: true });
      writeFileSync(`desktop-smoke/${Date.now()}.png`, Buffer.from(screenshot, 'base64'));
    }
    await call('DELETE', `/session/${sessionId}`);
  }
}

try {
  await withSession(async (script) => {
    await until('app renders', () => script("return document.querySelector('#root')?.childElementCount > 0"));
    assert(true, 'the app renders into #root');

    const assets = await script(
      "return [...document.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]')]" +
      '.map((el) => el.src || el.href).filter((url) => url.startsWith(location.origin))',
    );
    assert(assets.length > 0, `entry assets are referenced (${assets.length})`);
    assert(assets.every((url) => new URL(url).pathname.startsWith('/assets/')), 'assets use the root base path');
    assert(await script("return document.styleSheets.length > 0 && getComputedStyle(document.body).margin === '0px'"),
      'the stylesheet is applied');

    for (const route of ['archive', 'settings', 'privacy']) {
      await script(`location.hash = '#/${route}'`);
      await until(`route ${route}`, () =>
        script(`return location.hash.startsWith('#/${route}') && document.querySelector('#root').childElementCount > 0`));
      assert(!(await script("return document.body.innerText.includes('Route Error')")), `route ${route} loads without a route error`);
    }

    await script("localStorage.setItem('desktop-smoke', 'kept')");
    assert((await script('return !!window.indexedDB')) === true, 'IndexedDB is available');
  });

  await withSession(async (script) => {
    await until('app renders after restart', () => script("return document.querySelector('#root')?.childElementCount > 0"));
    assert(true, 'the app starts a second time');
    assert((await script("return localStorage.getItem('desktop-smoke')")) === 'kept', 'web storage survives a restart');
  });
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
} finally {
  driver.kill();
}
