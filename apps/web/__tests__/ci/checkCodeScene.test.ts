// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(__dirname, '../../../../scripts/ci/check-codescene.mjs');
let dir: string;

function writeStubCli(body: string): string {
  const stubPath = join(dir, 'cs-stub.mjs');
  writeFileSync(stubPath, `#!/usr/bin/env node\n${body}\n`);
  chmodSync(stubPath, 0o755);
  return stubPath;
}

function runCheck(args: string[], bin: string) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, CODESCENE_BIN: bin },
  });
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'cs-check-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('check-codescene preflight (#238, #244)', () => {
  it('returns exit 0 and clean JSON receipt when staged delta has no regressions', () => {
    const stub = writeStubCli(`
      const args = process.argv.slice(2);
      if (args[0] === 'version') { console.log('cs version 1.0.60'); process.exit(0); }
      if (process.env.CS_DISABLE_VERSION_CHECK !== '1') process.exit(9);
      console.log(JSON.stringify({
        metadata: { status: 'no-issues-found', 'code-health-eligible-file-count': 2, 'checked-file-count': 2 },
        results: []
      }));
    `);
    const res = runCheck(['--mode', 'staged', '--json'], stub);
    expect(res.status).toBe(0);
    expect(JSON.parse(res.stdout)).toMatchObject({
      status: 'clean',
      mode: 'staged',
      cliVersion: 'cs version 1.0.60',
      eligibleFiles: 2,
      checkedFiles: 2,
    });
  });

  it('returns exit 1 and degraded receipt when CodeScene reports regressions', () => {
    const stub = writeStubCli(`
      const args = process.argv.slice(2);
      if (args[0] === 'version') { console.log('cs version 1.0.60'); process.exit(0); }
      console.log(JSON.stringify({
        metadata: { status: 'issues-found', 'code-health-eligible-file-count': 1, 'checked-file-count': 1 },
        results: [{ name: 'apps/web/foo.ts', 'old-score': 10.0, 'new-score': 9.1 }]
      }));
      process.exit(1);
    `);
    const res = runCheck(['--mode', 'staged', '--json'], stub);
    expect(res.status).toBe(1);
    expect(JSON.parse(res.stdout)).toMatchObject({ status: 'degraded', checkedFiles: 1 });
  });

  it('distinguishes unavailable binary (exit 2) and supports --allow-unavailable', () => {
    const missingBin = join(dir, 'missing-cs-binary');
    const strict = runCheck(['--mode', 'staged', '--json'], missingBin);
    expect(strict.status).toBe(2);
    expect(JSON.parse(strict.stdout)).toMatchObject({ status: 'unavailable' });

    const permissive = runCheck(['--mode', 'staged', '--allow-unavailable', '--json'], missingBin);
    expect(permissive.status).toBe(0);
    expect(JSON.parse(permissive.stdout)).toMatchObject({ status: 'unavailable' });
  });

  it('distinguishes unauthenticated CLI failures (exit 3) from Code Health degradations', () => {
    const stub = writeStubCli(`
      const args = process.argv.slice(2);
      if (args[0] === 'version') { console.log('cs version 1.0.60'); process.exit(0); }
      console.error('Error: not authenticated — run cs auth login');
      process.exit(1);
    `);
    const strict = runCheck(['--mode', 'staged', '--json'], stub);
    expect(strict.status).toBe(3);
    expect(JSON.parse(strict.stdout)).toMatchObject({ status: 'unauthenticated' });

    const permissive = runCheck(['--mode', 'staged', '--allow-unavailable', '--json'], stub);
    expect(permissive.status).toBe(0);
    expect(JSON.parse(permissive.stdout)).toMatchObject({ status: 'unauthenticated' });
  });

  it('reviews explicit file paths cleanly and flags files with biomarkers in --mode files', () => {
    const stub = writeStubCli(`
      const args = process.argv.slice(2);
      if (args[0] === 'version') { console.log('cs version 1.0.60'); process.exit(0); }
      const file = args[1];
      const review = file.includes('complex') ? [{ category: 'Complex Method' }] : [];
      console.log(JSON.stringify({ path: file, score: review.length ? 9.4 : 10.0, review }));
    `);
    const ok = runCheck(['--mode', 'files', '--json', 'apps/web/clean.ts'], stub);
    expect(ok.status).toBe(0);
    expect(JSON.parse(ok.stdout)).toMatchObject({ status: 'clean', checkedFiles: 1 });

    const bad = runCheck(['--mode', 'files', '--json', 'apps/web/complex.ts'], stub);
    expect(bad.status).toBe(1);
    expect(JSON.parse(bad.stdout)).toMatchObject({ status: 'degraded', checkedFiles: 1 });
  });
});
