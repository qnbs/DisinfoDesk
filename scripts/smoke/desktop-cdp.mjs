// Drives the installed Windows app through the DevTools protocol of WebView2.
// Usage: node scripts/smoke/desktop-cdp.mjs <path-to-exe>
/* global console, fetch */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { checkFirstStart, checkRestart, until } from './desktop-checks.mjs';

const endpoint = 'http://127.0.0.1:9222';
const env = { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9222' };

async function withApp(name, run) {
  const app = spawn(process.argv[2], [], { env, stdio: 'inherit' });
  try {
    await until('DevTools endpoint', async () => (await fetch(`${endpoint}/json/version`)).ok);
    const browser = await chromium.connectOverCDP(endpoint);
    const page = await until('app page', async () => browser.contexts()[0]?.pages()[0]);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const script = (code) => page.evaluate(`(() => { ${code} })()`);
    script.async = (code, args) => page.evaluate(
      `new Promise((done) => (function () { ${code} }).apply(null, [...${JSON.stringify(args)}, done]))`,
    );
    try {
      await run(script);
      if (errors.length > 0) throw new Error(`page errors: ${errors.join('; ')}`);
    } finally {
      await page.screenshot({ path: `desktop-smoke/${name}.png` }).catch(() => undefined);
      await browser.close();
    }
  } finally {
    const exited = once(app, 'exit');
    app.kill();
    await exited;
    await sleep(5_000); // WebView2 closes its own processes after the host has ended
  }
}

try {
  await withApp('first-start', checkFirstStart);
  await withApp('restart', checkRestart);
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
}
