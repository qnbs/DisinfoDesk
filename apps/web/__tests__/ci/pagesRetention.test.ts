// @vitest-environment node
/** What scripts/ci/pages-retention.sh may delete, and above all what it must keep (#242). Runs it with a fake gh. */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const script = resolve(__dirname, '../../../../scripts/ci/pages-retention.sh');
let folder: string;

/** Records, newest last, with the state that the API reports for each. */
interface Deployment { id: number; state: string }

const FAKE_GH = `#!/usr/bin/env bash
echo "$*" >> "$CALLS"
case "$*" in
  *'-X DELETE'* | *'-X POST'*) exit 0 ;;
  *deployments\\?environment=*) cat "$RECORDS" ;;
  *statuses*) id="\${2#*deployments/}"; cat "$STATES/\${id%%/*}" ;;
  *) echo "unexpected call: $*" >&2; exit 9 ;;
esac
`;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'retention-'));
  writeFileSync(join(folder, 'gh'), FAKE_GH);
  chmodSync(join(folder, 'gh'), 0o755);
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

function run(deployments: Deployment[], env: Record<string, string> = {}) {
  const records = deployments.map(({ id }, i) => `${id}\t2026-12-01T00:00:${String(i).padStart(2, '0')}Z\tabc${id}`);
  writeFileSync(join(folder, 'records'), records.map((line) => `${line}\n`).join(''));
  for (const { id, state } of deployments) writeFileSync(join(folder, String(id)), `${state}\n`);
  const { status, stdout } = spawnSync('bash', [script], {
    encoding: 'utf8',
    env: { PATH: `${folder}${delimiter}${process.env.PATH}`, REPO: 'o/r', RECORDS: join(folder, 'records'), STATES: folder, CALLS: join(folder, 'calls'), ...env },
  });
  const calls = existsSync(join(folder, 'calls')) ? readFileSync(join(folder, 'calls'), 'utf8') : '';
  const deleted = [...calls.matchAll(/-X DELETE repos\/o\/r\/deployments\/(\d+)/g)].map(([, id]) => Number(id));
  return { status, stdout, calls, deleted: deleted.sort((a, b) => a - b) };
}

const inactive = (...ids: number[]): Deployment[] => ids.map((id) => ({ id, state: 'inactive' }));
const live = (id: number): Deployment => ({ id, state: 'success' });

describe('number of records to keep', () => {
  it.each(['0', '1', '2', '-1', '-5', '3.5', '3a', 'a3', ' 3', '3 ', '+3', '0x9', '1e3', 'three', '*', '$(id)', '3;4', '3\n4', '99999999999999999999'])('refuses %j and touches nothing', (KEEP) => {
    const { status, calls } = run([...inactive(1, 2, 3, 4), live(5)], { KEEP, DRY_RUN: 'false' });
    expect(status).toBe(2);
    expect(calls).toBe('');
  });

  it.each([['3', [1, 2]], ['4', [1]], ['03', [1, 2]], ['', [1, 2]], ['10', []]])('accepts %j', (KEEP, deleted) => {
    const result = run([...inactive(1, 2, 3, 4), live(5)], { KEEP, DRY_RUN: 'false' });
    expect(result.status).toBe(0);
    expect(result.deleted).toEqual(deleted);
  });
});

describe('deletion', () => {
  it.each([undefined, 'true', 'yes', '1', 'FALSE', ' false'])('deletes nothing unless DRY_RUN is exactly "false" (%j)', (value) => {
    const { status, calls } = run([...inactive(1, 2, 3, 4), live(5)], value === undefined ? {} : { DRY_RUN: value });
    expect(status).toBe(0);
    expect(calls).not.toMatch(/-X (DELETE|POST)/);
  });

  it('keeps the live site, even if it is not among the newest', () => {
    const { status, deleted } = run([...inactive(1), live(2), ...inactive(3, 4, 5, 6)], { DRY_RUN: 'false' });
    expect(status).toBe(0);
    expect(deleted).toEqual([1, 3]);
  });

  it.each(['in_progress', 'queued', 'pending', 'waiting', 'unknown', 'something_new'])('keeps records in state %s', (state) => {
    const { deleted } = run([{ id: 1, state }, ...inactive(2, 3, 4), live(5)], { DRY_RUN: 'false' });
    expect(deleted).toEqual([2]);
  });

  it('deactivates a record before it deletes it', () => {
    const { calls, deleted } = run([{ id: 1, state: 'failure' }, ...inactive(3, 4), live(5)], { DRY_RUN: 'false' });
    expect(deleted).toEqual([1]);
    expect(calls).toContain('-X POST repos/o/r/deployments/1/statuses -f state=inactive');
    expect(calls.indexOf('-X POST repos/o/r/deployments/1/statuses')).toBeLessThan(calls.indexOf('-X DELETE repos/o/r/deployments/1'));
  });

  it.each([[[]], [inactive(1, 2, 3, 4, 5)]])('refuses to delete anything without a successful deployment', (deployments) => {
    const { status, calls } = run(deployments, { DRY_RUN: 'false' });
    expect(status).toBe(1);
    expect(calls).not.toMatch(/-X (DELETE|POST)/);
  });

  it('refuses to run without a repository', () => {
    const { status, calls } = run([live(5)], { REPO: '', DRY_RUN: 'false' });
    expect(status).not.toBe(0);
    expect(calls).toBe('');
  });

  it('asks for nothing but deployments of github-pages', () => {
    const { calls } = run([...inactive(1, 2, 3, 4), live(5)], { DRY_RUN: 'false' });
    for (const call of calls.trim().split('\n').filter(Boolean)) expect(call).toMatch(/repos\/o\/r\/deployments|^\s|\.\[\]|select|@tsv/);
    expect(calls).toContain('deployments?environment=github-pages');
  });
});
