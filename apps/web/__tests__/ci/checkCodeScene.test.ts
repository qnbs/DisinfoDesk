// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(__dirname, '../../../../scripts/ci/check-codescene.mjs');
const FULL_SHA_RE = /^[0-9a-f]{40}$/;
let dir: string;

function writeStubCli(body: string): string {
  const stubPath = join(dir, 'cs-stub.mjs');
  writeFileSync(stubPath, `#!/usr/bin/env node\n${body}\n`);
  chmodSync(stubPath, 0o755);
  return stubPath;
}

function writeDeltaStub(payload: unknown, exitCode = 0, requireVersionCheckEnv = false): string {
  const raw = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const envGuard = requireVersionCheckEnv ? "if (process.env.CS_DISABLE_VERSION_CHECK !== '1') process.exit(9);" : '';
  return writeStubCli(`
    const args = process.argv.slice(2);
    if (args[0] === 'version') { console.log('cs version 1.0.61'); process.exit(0); }
    ${envGuard}
    process.stdout.write(${JSON.stringify(raw)});
    process.exit(${exitCode});
  `);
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
  it('returns exit 0 and clean JSON receipt with full headSha when staged delta covers all eligible files', () => {
    const stub = writeDeltaStub({
      metadata: {
        status: 'no-issues-found',
        'total-modified-file-count': 3,
        'code-health-eligible-file-count': 2,
        'checked-file-count': 2,
      },
      results: [],
    }, 0, true);

    const res = runCheck(['--mode', 'staged', '--json'], stub);
    expect(res.status).toBe(0);
    const receipt = JSON.parse(res.stdout);
    expect(receipt).toMatchObject({
      status: 'clean',
      mode: 'staged',
      cliVersion: 'cs version 1.0.61',
      totalModifiedFiles: 3,
      eligibleFiles: 2,
      checkedFiles: 2,
      deltaStatus: 'no-issues-found',
    });
    expect(receipt.headSha).toMatch(FULL_SHA_RE);
  });

  it('distinguishes legitimate empty eligible scope from clean qualification without false failure', () => {
    const stub = writeDeltaStub({
      metadata: {
        status: 'no-files-modified',
        'total-modified-file-count': 0,
        'code-health-eligible-file-count': 0,
        'checked-file-count': 0,
      },
      results: [],
    });

    const res = runCheck(['--mode', 'staged', '--json'], stub);
    expect(res.status).toBe(0);
    expect(JSON.parse(res.stdout)).toMatchObject({
      status: 'empty-scope',
      totalModifiedFiles: 0,
      eligibleFiles: 0,
      checkedFiles: 0,
    });
  });

  it('records full 40-char baseSha, mergeBaseSha, and headSha in --mode pr receipts', () => {
    const stub = writeDeltaStub({
      metadata: {
        status: 'no-issues-found',
        'total-modified-file-count': 1,
        'code-health-eligible-file-count': 1,
        'checked-file-count': 1,
      },
      results: [],
    });

    const res = runCheck(['--mode', 'pr', '--base', 'HEAD', '--json'], stub);
    expect(res.status).toBe(0);
    const receipt = JSON.parse(res.stdout);
    expect(receipt.status).toBe('clean');
    expect(receipt.baseRef).toBe('HEAD');
    expect(receipt.baseSha).toMatch(FULL_SHA_RE);
    expect(receipt.mergeBaseSha).toMatch(FULL_SHA_RE);
    expect(receipt.headSha).toMatch(FULL_SHA_RE);
  });

  it('fails closed on exit 0 with empty, malformed, or unexpected delta JSON even with --allow-unavailable', () => {
    const invalidPayloads = [
      '',
      'not-json',
      '{}',
      '{"metadata":{},"results":[]}',
      '{"metadata":{"status":"no-issues-found","total-modified-file-count":1,"code-health-eligible-file-count":2,"checked-file-count":1},"results":[]}',
    ];
    for (const payload of invalidPayloads) {
      const stub = writeDeltaStub(payload);
      const res = runCheck(['--mode', 'staged', '--allow-unavailable', '--json'], stub);
      expect(res.status).toBe(1);
      expect(JSON.parse(res.stdout).status).toBe('malformed');
    }
  });

  it('fails closed with status incomplete when checked-file-count < eligible-file-count even on exit 0 and --allow-unavailable', () => {
    const stub = writeDeltaStub({
      metadata: {
        status: 'no-issues-found',
        'total-modified-file-count': 5,
        'code-health-eligible-file-count': 4,
        'checked-file-count': 3,
      },
      results: [],
    });

    const res = runCheck(['--mode', 'staged', '--allow-unavailable', '--json'], stub);
    expect(res.status).toBe(1);
    expect(JSON.parse(res.stdout)).toMatchObject({
      status: 'incomplete',
      eligibleFiles: 4,
      checkedFiles: 3,
    });
  });

  it('returns exit 1 and degraded receipt when CodeScene reports regressions even with --allow-unavailable', () => {
    const stub = writeDeltaStub({
      metadata: {
        status: 'issues-found',
        'total-modified-file-count': 1,
        'code-health-eligible-file-count': 1,
        'checked-file-count': 1,
      },
      results: [{ name: 'apps/web/foo.ts', 'old-score': 10.0, 'new-score': 9.1 }],
    }, 1);

    const res = runCheck(['--mode', 'staged', '--allow-unavailable', '--json'], stub);
    expect(res.status).toBe(1);
    expect(JSON.parse(res.stdout)).toMatchObject({ status: 'degraded', checkedFiles: 1 });
  });

  it('distinguishes unavailable binary (exit 2) and supports --allow-unavailable without claiming clean', () => {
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
      if (args[0] === 'version') { console.log('cs version 1.0.61'); process.exit(0); }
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

  it('reviews explicit file paths cleanly, flags biomarkers, and fails closed on malformed review JSON', () => {
    const stub = writeStubCli(`
      const args = process.argv.slice(2);
      if (args[0] === 'version') { console.log('cs version 1.0.61'); process.exit(0); }
      const file = args[1];
      if (file.includes('malformed-missing-score')) { console.log(JSON.stringify({ path: file, review: [] })); process.exit(0); }
      if (file.includes('malformed-bad-review')) { console.log(JSON.stringify({ path: file, score: 10.0, review: 'none' })); process.exit(0); }
      const review = file.includes('complex') ? [{ category: 'Complex Method' }] : [];
      console.log(JSON.stringify({ path: file, score: review.length ? 9.4 : 10.0, review }));
    `);

    const ok = runCheck(['--mode', 'files', '--json', 'apps/web/clean.ts'], stub);
    expect(ok.status).toBe(0);
    expect(JSON.parse(ok.stdout)).toMatchObject({ status: 'clean', checkedFiles: 1 });

    const bad = runCheck(['--mode', 'files', '--allow-unavailable', '--json', 'apps/web/complex.ts'], stub);
    expect(bad.status).toBe(1);
    expect(JSON.parse(bad.stdout)).toMatchObject({ status: 'degraded', checkedFiles: 1 });

    const missingScore = runCheck(['--mode', 'files', '--allow-unavailable', '--json', 'apps/web/malformed-missing-score.ts'], stub);
    expect(missingScore.status).toBe(1);
    expect(JSON.parse(missingScore.stdout)).toMatchObject({ status: 'malformed' });

    const badReview = runCheck(['--mode', 'files', '--allow-unavailable', '--json', 'apps/web/malformed-bad-review.ts'], stub);
    expect(badReview.status).toBe(1);
    expect(JSON.parse(badReview.stdout)).toMatchObject({ status: 'malformed' });
  });

  it('preserves earlier file findings and retains exit 1 if a later file fails authentication under --allow-unavailable', () => {
    const stub = writeStubCli(`
      const args = process.argv.slice(2);
      if (args[0] === 'version') { console.log('cs version 1.0.61'); process.exit(0); }
      const file = args[1];
      if (file.includes('first-complex')) {
        console.log(JSON.stringify({ path: file, score: 9.2, review: [{ category: 'Complex Method' }] }));
        process.exit(0);
      }
      console.error('Error: not authenticated — run cs auth login');
      process.exit(1);
    `);

    const res = runCheck(['--mode', 'files', '--allow-unavailable', '--json', 'apps/web/first-complex.ts', 'apps/web/second-auth.ts'], stub);
    expect(res.status).toBe(1);
    expect(JSON.parse(res.stdout)).toMatchObject({
      status: 'degraded',
      eligibleFiles: 2,
      checkedFiles: 1,
      reviews: [{ path: 'apps/web/first-complex.ts', score: 9.2, findingsCount: 1 }],
    });
  });

  it('tolerates a leading -- separator and rejects unexpected positional arguments in delta modes', () => {
    const stub = writeDeltaStub({
      metadata: {
        status: 'no-issues-found',
        'total-modified-file-count': 1,
        'code-health-eligible-file-count': 1,
        'checked-file-count': 1,
      },
      results: [],
    });

    const withSeparator = runCheck(['--', '--mode', 'pr', '--base', 'HEAD', '--json'], stub);
    expect(withSeparator.status).toBe(0);
    expect(JSON.parse(withSeparator.stdout)).toMatchObject({ status: 'clean', mode: 'pr', baseRef: 'HEAD' });

    const strayPositional = runCheck(['--mode', 'staged', '--json', 'unexpected-arg'], stub);
    expect(strayPositional.status).toBe(1);
    expect(JSON.parse(strayPositional.stdout)).toMatchObject({ status: 'failed' });
  });
});
