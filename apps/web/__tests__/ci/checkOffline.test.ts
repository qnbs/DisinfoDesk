// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(__dirname, '../../../../scripts/ci/check-offline.mjs');
const FILES = ['assets/index-a.js', 'assets/lazy-b.js', 'assets/style-c.css', 'assets/font-d.woff2', 'icons/icon.svg', 'licenses/A.txt'];
let dist: string;

const build = (precached: string[], quote = '"') =>
  writeFileSync(join(dist, 'sw.js'), `s.precacheAndRoute([${precached.map((url) => `{url:${quote}${url}${quote},revision:null}`)}])`);
const check = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

beforeEach(() => {
  dist = mkdtempSync(join(tmpdir(), 'dist-'));
  for (const folder of ['assets', 'icons', 'licenses']) mkdirSync(join(dist, folder));
  for (const file of FILES) writeFileSync(join(dist, file), '');
});
afterEach(() => rmSync(dist, { recursive: true, force: true }));

describe('check-offline', () => {
  it.each(['"', "'"])('accepts a service worker that has every file (%s)', (quote) => {
    build(['index.html', ...FILES], quote);
    expect(check(dist)).toMatchObject({ status: 0 });
  });

  it.each(['index.html', ...FILES])('fails if %s is missing', (missing) => {
    build(['index.html', ...FILES].filter((file) => file !== missing));
    const { status, stdout } = check(dist);
    expect(status).toBe(1);
    expect(stdout).toContain(missing);
  });

  it('fails if nothing is cached, or if there is no service worker', () => {
    build([]);
    expect(check(dist).status).toBe(1);
    rmSync(join(dist, 'sw.js'));
    expect(check(dist).status).not.toBe(0);
  });

  it('checks every target, and does not pass without one', () => {
    build(['index.html', ...FILES]);
    expect(check(dist, join(dist, 'none')).status).not.toBe(0);
    expect(check().status).not.toBe(0);
  });
});
