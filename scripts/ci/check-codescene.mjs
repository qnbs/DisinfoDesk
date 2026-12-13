// Lightweight, noninteractive CodeScene CLI shift-left preflight (#238, #244).
// Usage:
//   node scripts/ci/check-codescene.mjs [--mode staged|pr|files] [--base origin/main] [--allow-unavailable] [--json] [files...]
// Exit codes: 0 = clean (or unavailable with --allow-unavailable), 1 = findings/error, 2 = cs missing, 3 = unauthenticated.
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { parseArgs as parseCliArgs } from 'node:util';

const AUTH_ERROR_PATTERN = /auth|login|token|license|credential|permission denied|read-only|not authenticated/i;
const VALID_MODES = new Set(['staged', 'pr', 'files']);
const BASE_DELTA_FLAGS = ['--error-on-warnings', '--output-format', 'json', '--include-metadata'];

function parseOptions(argv) {
  const { values, positionals } = parseCliArgs({
    args: argv,
    allowPositionals: true,
    options: {
      mode: { type: 'string', default: 'staged' },
      base: { type: 'string', default: 'origin/main' },
      'allow-unavailable': { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
    },
  });
  return {
    mode: values.mode,
    base: values.base,
    allowUnavailable: values['allow-unavailable'],
    json: values.json,
    files: positionals,
  };
}

function runCommand(bin, args) {
  return spawnSync(bin, args, {
    encoding: 'utf8',
    env: { ...process.env, CS_DISABLE_VERSION_CHECK: '1' },
  });
}

function parseJsonSafe(raw) {
  try {
    return JSON.parse(String(raw));
  } catch {
    return null;
  }
}

function runGit(args) {
  const res = runCommand('git', args);
  return res.status === 0 ? res.stdout.trim() : null;
}

function classifyFailure(res) {
  if (res.error?.code === 'ENOENT') {
    return { status: 'unavailable', code: 2, reason: 'CodeScene CLI binary not found on PATH.' };
  }
  const combined = `${res.stderr ?? ''}\n${res.stdout ?? ''}`;
  if (AUTH_ERROR_PATTERN.test(combined)) {
    return { status: 'unauthenticated', code: 3, reason: 'CodeScene CLI could not access valid local authentication/license.' };
  }
  const detail = (res.stderr || res.stdout || 'CodeScene check failed.').trim().slice(0, 300);
  return { status: 'failed', code: 1, reason: detail };
}

function errorOutcome(err, mode, cliVersion) {
  return {
    code: err.code,
    receipt: { status: err.status, mode, cliVersion, reason: err.reason },
  };
}

function resolveExitCode(code, allowUnavailable) {
  return allowUnavailable && (code === 2 || code === 3) ? 0 : code;
}

function formatHumanSummary(receipt) {
  const lines = [
    `[codescene] ${receipt.status.toUpperCase()} · mode=${receipt.mode} · cli=${receipt.cliVersion ?? 'unknown'}`,
  ];
  if (receipt.checkedFiles != null) {
    lines[0] += ` (${receipt.checkedFiles}/${receipt.eligibleFiles} eligible files)`;
  }
  if (receipt.base && receipt.head) {
    lines.push(`[codescene] range=${receipt.base}..${receipt.head}`);
  }
  if (receipt.reason) {
    lines.push(`[codescene] detail=${receipt.reason}`);
  }
  return lines.join('\n');
}

function emitReceipt(receipt, asJson) {
  console.log(asJson ? JSON.stringify(receipt, null, 2) : formatHumanSummary(receipt));
}

function buildDeltaInvocation(opts) {
  if (opts.mode !== 'pr') {
    return { args: ['delta', '--staged', ...BASE_DELTA_FLAGS], base: null, head: null };
  }
  const mergeBase = runGit(['merge-base', opts.base, 'HEAD']);
  if (!mergeBase) {
    return { error: `Could not resolve git merge-base against ${opts.base}.` };
  }
  return {
    args: ['delta', mergeBase, 'HEAD', ...BASE_DELTA_FLAGS],
    base: mergeBase.slice(0, 12),
    head: runGit(['rev-parse', '--short', 'HEAD']),
  };
}

function extractDeltaCounts(parsed) {
  const meta = parsed?.metadata ?? {};
  return {
    eligibleFiles: meta['code-health-eligible-file-count'] ?? 0,
    checkedFiles: meta['checked-file-count'] ?? 0,
    results: parsed?.results ?? [],
  };
}

function runDelta(bin, opts, cliVersion) {
  const invocation = buildDeltaInvocation(opts);
  if (invocation.error) {
    return { code: 1, receipt: { status: 'failed', mode: opts.mode, cliVersion, reason: invocation.error } };
  }
  const res = runCommand(bin, invocation.args);
  const parsed = parseJsonSafe(res.stdout);
  const context = { mode: opts.mode, cliVersion, base: invocation.base, head: invocation.head };
  if (res.status === 0) {
    return { code: 0, receipt: { status: 'clean', ...context, ...extractDeltaCounts(parsed) } };
  }
  if (parsed?.results) {
    return {
      code: 1,
      receipt: { status: 'degraded', ...context, ...extractDeltaCounts(parsed), reason: 'CodeScene reported Code Health degradations or warnings.' },
    };
  }
  return errorOutcome(classifyFailure(res), opts.mode, cliVersion);
}

function reviewSingleFile(bin, file) {
  const res = runCommand(bin, ['review', file, '--output-format', 'json']);
  const parsed = parseJsonSafe(res.stdout);
  if (res.status !== 0 || !parsed) {
    return { error: classifyFailure(res) };
  }
  const findingsCount = Array.isArray(parsed.review) ? parsed.review.length : 0;
  return {
    review: { path: parsed.path ?? file, score: parsed.score ?? null, findingsCount },
  };
}

function summarizeFileReviews(reviews, cliVersion) {
  const hasFindings = reviews.some((item) => item.findingsCount > 0);
  return {
    code: hasFindings ? 1 : 0,
    receipt: {
      status: hasFindings ? 'degraded' : 'clean',
      mode: 'files',
      cliVersion,
      eligibleFiles: reviews.length,
      checkedFiles: reviews.length,
      reviews,
      reason: hasFindings ? 'One or more reviewed files have Code Health findings.' : undefined,
    },
  };
}

function runFileReviews(bin, files, cliVersion) {
  if (files.length === 0) {
    return { code: 1, receipt: { status: 'failed', mode: 'files', cliVersion, reason: 'No file paths provided for --mode files.' } };
  }
  const reviews = [];
  for (const file of files) {
    const entry = reviewSingleFile(bin, file);
    if (entry.error) return errorOutcome(entry.error, 'files', cliVersion);
    reviews.push(entry.review);
  }
  return summarizeFileReviews(reviews, cliVersion);
}

function detectCliVersion(bin) {
  const res = runCommand(bin, ['version']);
  if (res.status !== 0) return { error: classifyFailure(res) };
  return { cliVersion: res.stdout.trim().split('\n')[0] || 'unknown' };
}

function executePreflight(opts) {
  if (!VALID_MODES.has(opts.mode)) {
    return { code: 1, receipt: { status: 'failed', mode: opts.mode, reason: `Unsupported mode: ${opts.mode}` } };
  }
  const bin = process.env.CODESCENE_BIN || 'cs';
  const versionCheck = detectCliVersion(bin);
  if (versionCheck.error) return errorOutcome(versionCheck.error, opts.mode, null);
  return opts.mode === 'files'
    ? runFileReviews(bin, opts.files, versionCheck.cliVersion)
    : runDelta(bin, opts, versionCheck.cliVersion);
}

const options = parseOptions(process.argv.slice(2));
const outcome = executePreflight(options);
emitReceipt(outcome.receipt, options.json);
process.exit(resolveExitCode(outcome.code, options.allowUnavailable));
