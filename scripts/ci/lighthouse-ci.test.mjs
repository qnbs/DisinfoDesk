import assert from 'node:assert/strict';
import { afterEach, it } from 'node:test';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runLighthouseCi } from './lighthouse-ci.mjs';

const roots = [];
const logs = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  logs.length = 0;
});

function createRoot() {
  const root = mkdtempSync(join(tmpdir(), 'disinfodesk-lhci-'));
  roots.push(root);
  writeFileSync(join(root, 'lighthouserc.json'), JSON.stringify({
    ci: { collect: { numberOfRuns: 3, url: ['http://localhost/DisinfoDesk/'] } },
  }));
  return root;
}

function createAutorunHandler(root, {
  autorunStatus = 0,
  reportCount = 3,
  assertionResults = '[]',
  autorunError,
  beforeAutorun = () => {},
} = {}) {
  return () => {
    beforeAutorun();
    if (autorunError) return { error: autorunError, status: null };
    const resultsDir = join(root, '.lighthouseci');
    for (let index = 0; index < reportCount; index += 1) {
      writeFileSync(join(resultsDir, `lhr-${index}.json`), '{}');
    }
    if (assertionResults !== null) {
      writeFileSync(join(resultsDir, 'assertion-results.json'), assertionResults);
    }
    return { status: autorunStatus };
  };
}

function createRunner(root, options = {}) {
  const {
    budgetStatus = 0,
    stageStatus = 0,
    beforeBudget = () => {},
    beforeStage = () => {},
  } = options;
  const calls = [];
  const handlers = [
    () => {
      beforeStage();
      return { status: stageStatus };
    },
    createAutorunHandler(root, options),
    () => {
      beforeBudget();
      return { status: budgetStatus };
    },
  ];
  const spawnSyncImpl = (command, args, processOptions) => {
    calls.push({ command, args, options: processOptions });
    const handler = handlers[calls.length - 1];
    if (!handler) throw new Error(`Unexpected command: ${command} ${args.join(' ')}`);
    return handler();
  };
  return { calls, spawnSyncImpl };
}

const fileSystem = {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
};
const logger = { error: (...parts) => logs.push(parts.join(' ')) };

it('clears stale outputs, preserves autorun assertions, and runs budgets on fresh reports', () => {
  const root = createRoot();
  const resultsDir = join(root, '.lighthouseci');
  mkdirSync(resultsDir);
  writeFileSync(join(resultsDir, 'lhr-stale.json'), '{}');
  writeFileSync(join(resultsDir, 'assertion-results.json'), 'stale');
  writeFileSync(join(resultsDir, 'autorun-assertion-results.json'), 'stale');
  const freshAssertions = JSON.stringify([{ name: 'performance', passed: false }]);
  const runner = createRunner(root, {
    assertionResults: freshAssertions,
    beforeStage: () => {
      assert.equal(existsSync(join(resultsDir, 'lhr-stale.json')), false);
      assert.equal(existsSync(join(resultsDir, 'assertion-results.json')), false);
      assert.equal(existsSync(join(resultsDir, 'autorun-assertion-results.json')), false);
    },
    beforeAutorun: () => {
      assert.equal(existsSync(join(resultsDir, 'lhr-stale.json')), false);
      assert.equal(existsSync(join(resultsDir, 'assertion-results.json')), false);
      assert.equal(existsSync(join(resultsDir, 'autorun-assertion-results.json')), false);
    },
    beforeBudget: () => {
      assert.equal(readFileSync(join(resultsDir, 'autorun-assertion-results.json'), 'utf8'), freshAssertions);
    },
  });

  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 0);
  assert.equal(runner.calls.length, 3);
  assert.equal(runner.calls[1].args[2], 'autorun');
  assert.equal(runner.calls[2].args.at(-1), '--budgetsFile=./budget.json');
});

it('runs independent budgets when autorun fails a blocking assertion but produced every report', () => {
  const root = createRoot();
  const runner = createRunner(root, { autorunStatus: 1 });
  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 1);
  assert.equal(runner.calls.length, 3);
  assert.equal(runner.calls[2].args[2], 'assert');
});

it('fails and skips budgets when autorun produces an incomplete report set', () => {
  const root = createRoot();
  const runner = createRunner(root, { reportCount: 2 });
  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 1);
  assert.equal(runner.calls.length, 2);
  assert.match(logs.join('\n'), /skipping resource-budget assertions/);
});

it('fails on missing autorun assertions while still evaluating budgets on fresh reports', () => {
  const root = createRoot();
  const runner = createRunner(root, { assertionResults: null });
  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 1);
  assert.equal(runner.calls.length, 3);
  assert.match(logs.join('\n'), /Could not preserve this run's Lighthouse assertions/);
});

it('fails a healthcheck without running budgets against old reports', () => {
  const root = createRoot();
  const resultsDir = join(root, '.lighthouseci');
  mkdirSync(resultsDir);
  writeFileSync(join(resultsDir, 'lhr-old.json'), '{}');
  const runner = createRunner(root, {
    autorunStatus: 1,
    reportCount: 0,
    assertionResults: null,
    beforeAutorun: () => assert.equal(existsSync(join(resultsDir, 'lhr-old.json')), false),
  });

  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 1);
  assert.equal(runner.calls.length, 2);
});

it('clears prior outputs and fails before autorun when staging fails', () => {
  const root = createRoot();
  const resultsDir = join(root, '.lighthouseci');
  mkdirSync(resultsDir);
  writeFileSync(join(resultsDir, 'assertion-results.json'), 'stale');
  const runner = createRunner(root, {
    stageStatus: 1,
    beforeStage: () => assert.equal(existsSync(join(resultsDir, 'assertion-results.json')), false),
  });
  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 1);
  assert.equal(runner.calls.length, 1);
});

it('clears stale outputs before rejecting an invalid Lighthouse config', () => {
  const root = createRoot();
  const resultsDir = join(root, '.lighthouseci');
  mkdirSync(resultsDir);
  const staleResults = join(resultsDir, 'assertion-results.json');
  writeFileSync(staleResults, 'stale');
  writeFileSync(join(root, 'lighthouserc.json'), '{invalid');
  assert.throws(() => runLighthouseCi({ rootDir: root, fileSystem, logger }), SyntaxError);
  assert.equal(existsSync(staleResults), false);
});

it('fails process execution errors and filesystem result-copy failures', () => {
  const root = createRoot();
  const processFailure = createRunner(root, { autorunError: new Error('launch failed') });
  assert.equal(runLighthouseCi({ rootDir: root, ...processFailure, fileSystem, logger }), 1);
  assert.equal(processFailure.calls.length, 2);

  const copyFailure = createRoot();
  const runner = createRunner(copyFailure);
  const failingFileSystem = {
    ...fileSystem,
    copyFileSync: () => {
      throw new Error('disk full');
    },
  };
  assert.equal(runLighthouseCi({ rootDir: copyFailure, ...runner, fileSystem: failingFileSystem, logger }), 1);
  assert.equal(runner.calls.length, 3);
  assert.match(logs.join('\n'), /disk full/);
});

it('uses pnpm.cmd through a shell only on Windows', () => {
  const root = createRoot();
  const runner = createRunner(root);
  assert.equal(runLighthouseCi({
    rootDir: root,
    ...runner,
    fileSystem,
    logger,
    platform: 'win32',
  }), 0);
  assert.equal(runner.calls[1].command, 'pnpm.cmd');
  assert.equal(runner.calls[1].options.shell, true);
});

it('fails when the independent resource-budget assertion fails', () => {
  const root = createRoot();
  const runner = createRunner(root, { budgetStatus: 1 });
  assert.equal(runLighthouseCi({ rootDir: root, ...runner, fileSystem, logger }), 1);
  assert.equal(runner.calls.length, 3);
});
