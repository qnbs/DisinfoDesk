/* global console */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const FILE_SYSTEM = { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync };
const ASSERTION_RESULTS = 'assertion-results.json';
const AUTORUN_RESULTS = 'autorun-assertion-results.json';

function runCommand(command, args, { cwd, spawnSyncImpl, shell = false, logger }) {
  const result = spawnSyncImpl(command, args, { cwd, stdio: 'inherit', shell });
  if (result.error) {
    logger.error(`Failed to start ${command}: ${result.error.message}`);
    return 1;
  }
  if (result.signal) {
    logger.error(`${command} was terminated by ${result.signal}.`);
    return 1;
  }
  return result.status ?? 1;
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function hasConfiguredUrls(urls) {
  return Array.isArray(urls) && urls.length > 0;
}

function getExpectedReportCount(rootDir, fileSystem) {
  const config = JSON.parse(fileSystem.readFileSync(join(rootDir, 'lighthouserc.json'), 'utf8'));
  const collect = config.ci?.collect;
  const numberOfRuns = collect?.numberOfRuns;
  const urls = collect?.url;
  if (!isPositiveInteger(numberOfRuns)) throw new Error('Lighthouse CI requires a positive run count.');
  if (!hasConfiguredUrls(urls)) throw new Error('Lighthouse CI requires at least one configured URL.');
  return numberOfRuns * urls.length;
}

function copyAutorunResults(fileSystem, sourcePath, targetPath, logger) {
  try {
    fileSystem.copyFileSync(sourcePath, targetPath);
    return 0;
  } catch (error) {
    logger.error(`Could not preserve this run's Lighthouse assertions: ${error.message}`);
    return 1;
  }
}

function hasExpectedReportCount(resultsDir, expectedReportCount, fileSystem, logger) {
  const reportCount = fileSystem.readdirSync(resultsDir)
    .filter((name) => name.startsWith('lhr-') && name.endsWith('.json')).length;
  if (reportCount !== expectedReportCount) {
    logger.error(
      `Expected ${expectedReportCount} fresh Lighthouse report(s), found ${reportCount}; skipping resource-budget assertions.`,
    );
    return false;
  }
  return true;
}

export function runLighthouseCi({
  rootDir = ROOT_DIR,
  spawnSyncImpl = spawnSync,
  fileSystem = FILE_SYSTEM,
  platform = process.platform,
  logger = console,
} = {}) {
  const resultsDir = join(rootDir, '.lighthouseci');
  fileSystem.rmSync(resultsDir, { recursive: true, force: true });
  fileSystem.mkdirSync(resultsDir, { recursive: true });

  const expectedReportCount = getExpectedReportCount(rootDir, fileSystem);
  const assertionResultsPath = join(resultsDir, ASSERTION_RESULTS);
  const autorunResultsPath = join(resultsDir, AUTORUN_RESULTS);

  const stageStatus = runCommand(process.execPath, ['scripts/ci/stage-lighthouse.mjs'], {
    cwd: rootDir,
    spawnSyncImpl,
    logger,
  });
  if (stageStatus !== 0) return 1;

  const packageManager = platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  const shell = platform === 'win32';
  const autorunStatus = runCommand(
    packageManager,
    ['exec', 'lhci', 'autorun', '--config=./lighthouserc.json'],
    { cwd: rootDir, spawnSyncImpl, shell, logger },
  );

  const resultsCopyStatus = copyAutorunResults(
    fileSystem,
    assertionResultsPath,
    autorunResultsPath,
    logger,
  );
  if (!hasExpectedReportCount(resultsDir, expectedReportCount, fileSystem, logger)) return 1;

  const budgetStatus = runCommand(
    packageManager,
    ['exec', 'lhci', 'assert', '--no-lighthouserc', '--budgetsFile=./budget.json'],
    { cwd: rootDir, spawnSyncImpl, shell, logger },
  );
  return autorunStatus === 0 && resultsCopyStatus === 0 && budgetStatus === 0 ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runLighthouseCi();
}
