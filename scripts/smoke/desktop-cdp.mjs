// Drives the installed Windows app through the DevTools protocol of WebView2.
// The caller must enable port 9222 for the app, see .github/workflows/tauri.yml.
// Usage: node scripts/smoke/desktop-cdp.mjs <path-to-exe>
/* global console, fetch */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from '@playwright/test';
import { checkFirstStart, checkRestart, until } from './desktop-checks.mjs';

const endpoint = 'http://127.0.0.1:9222';

async function withApp(name, run) {
  const app = spawn(process.argv[2], [], { stdio: 'inherit' });
  // Registered now: an exit before the cleanup must not be missed.
  const exited = new Promise((resolve) => { app.once('exit', resolve); app.once('error', resolve); });
  try {
    await until('DevTools endpoint', async () => (await fetch(`${endpoint}/json/version`)).ok);
    const browser = await chromium.connectOverCDP(endpoint);
    const page = await until('app page', async () => browser.contexts()[0]?.pages()[0]);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    // Printed only when a check fails: the error page shows no stack, the console has it.
    const logged = [];
    page.on('console', (message) => {
      if (message.type() === 'error') logged.push(message.text());
    });

    try {
      await run((fn, arg) => page.evaluate(fn, arg));
      if (errors.length > 0) throw new Error(`page errors: ${errors.join('; ')}`);
    } catch (error) {
      if (logged.length > 0) console.error(`console errors of the app:\n${logged.join('\n')}`);
      throw error;
    } finally {
      mkdirSync('desktop-smoke', { recursive: true });
      await page.screenshot({ path: `desktop-smoke/${name}.png` }).catch(() => undefined);
      await browser.close();
    }
  } finally {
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
