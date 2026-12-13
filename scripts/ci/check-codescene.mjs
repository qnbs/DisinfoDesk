// Lightweight, noninteractive CodeScene CLI shift-left preflight (#238, #244).
// Usage:
//   node scripts/ci/check-codescene.mjs [--mode staged|pr|files] [--base origin/main] [--allow-unavailable] [--json] [files...]
// Exit codes: 0 = clean or empty-scope (or unavailable/unauthenticated with --allow-unavailable),
//             1 = degraded/malformed/incomplete/failed, 2 = cs missing, 3 = unauthenticated.
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { parseArgs as parseCliArgs } from 'node:util';

const AUTH_ERROR_PATTERN = /auth|login|token|license|credential|permission denied|read-only|not authenticated/i;
const VALID_MODES = new Set(['staged', 'pr', 'files']);
const BASE_DELTA_FLAGS = ['--error-on-warnings', '--output-format', 'json', '--include-metadata'];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonNegativeInt(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidCodeHealthScore(value) {
  if (typeof value !== 'number') return false;
  return Number.isFinite(value) && value >= 1 && value <= 10;
}

function parseOptions(argv) {
  const normalized = argv[0] === '--' ? argv.slice(1) : argv;
  const { values, positionals } = parseCliArgs({
    args: normalized,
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

function errorOutcome(err, context) {
  return {
    code: err.code,
    receipt: { status: err.status, ...context, reason: err.reason },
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
  if (receipt.mergeBaseSha && receipt.headSha) {
    lines.push(`[codescene] range=${receipt.mergeBaseSha}..${receipt.headSha}`);
  }
  if (receipt.reason) {
    lines.push(`[codescene] detail=${receipt.reason}`);
  }
  return lines.join('\n');
}

function emitReceipt(receipt, asJson) {
  const output = asJson ? JSON.stringify(receipt, null, 2) : formatHumanSummary(receipt);
  process.stdout.write(`${output}\n`);
}

function buildDeltaInvocation(opts) {
  if (opts.files.length > 0) {
    return { error: `Unexpected positional arguments in --mode ${opts.mode}: ${opts.files.join(', ')}` };
  }
  const headSha = runGit(['rev-parse', 'HEAD']);
  if (!headSha) return { error: 'Could not resolve full git HEAD SHA.' };
  if (opts.mode !== 'pr') {
    return {
      args: ['delta', '--staged', ...BASE_DELTA_FLAGS],
      context: { mode: opts.mode, baseRef: null, baseSha: null, mergeBaseSha: null, headSha },
    };
  }
  const baseSha = runGit(['rev-parse', opts.base]);
  if (!baseSha) return { error: `Could not resolve full git SHA for base ref ${opts.base}.` };
  const mergeBaseSha = runGit(['merge-base', baseSha, headSha]);
  if (!mergeBaseSha) return { error: `Could not resolve git merge-base between ${opts.base} and HEAD.` };
  return {
    args: ['delta', mergeBaseSha, headSha, ...BASE_DELTA_FLAGS],
    context: { mode: opts.mode, baseRef: opts.base, baseSha, mergeBaseSha, headSha },
  };
}

function hasValidDeltaEnvelope(parsed) {
  if (!isPlainObject(parsed)) return false;
  return Array.isArray(parsed.results) && isPlainObject(parsed.metadata);
}

function extractDeltaCounts(meta) {
  const totalModifiedFiles = meta['total-modified-file-count'];
  const eligibleFiles = meta['code-health-eligible-file-count'];
  const checkedFiles = meta['checked-file-count'];
  const allIntegers = [totalModifiedFiles, eligibleFiles, checkedFiles].every(isNonNegativeInt);
  if (!allIntegers) {
    return { error: 'Missing or invalid mandatory CodeScene delta metadata counts.' };
  }
  if (eligibleFiles > totalModifiedFiles || checkedFiles > eligibleFiles) {
    return { error: 'Inconsistent CodeScene delta metadata file counts.' };
  }
  return { counts: { totalModifiedFiles, eligibleFiles, checkedFiles } };
}

function parseDeltaMetadata(parsed) {
  if (!hasValidDeltaEnvelope(parsed)) {
    return { error: 'Missing or invalid CodeScene delta JSON payload (expected metadata object and results array).' };
  }
  if (!isNonEmptyString(parsed.metadata.status)) {
    return { error: 'Missing mandatory CodeScene delta metadata status.' };
  }
  const extracted = extractDeltaCounts(parsed.metadata);
  if (extracted.error) return extracted;
  return {
    summary: {
      deltaStatus: parsed.metadata.status.trim(),
      ...extracted.counts,
      results: parsed.results,
    },
  };
}

function evaluateCleanDelta(summary, context) {
  if (summary.checkedFiles < summary.eligibleFiles) {
    return {
      code: 1,
      receipt: {
        status: 'incomplete',
        ...context,
        ...summary,
        reason: `Incomplete CodeScene delta coverage: checked ${summary.checkedFiles} of ${summary.eligibleFiles} eligible files.`,
      },
    };
  }
  if (summary.eligibleFiles === 0) {
    if (summary.results.length > 0) {
      return {
        code: 1,
        receipt: { status: 'malformed', ...context, ...summary, reason: 'Unexpected findings reported for an empty eligible scope.' },
      };
    }
    return { code: 0, receipt: { status: 'empty-scope', ...context, ...summary } };
  }
  return { code: 0, receipt: { status: 'clean', ...context, ...summary } };
}

function evaluateNonZeroDelta(res, parsed, context) {
  const validated = parseDeltaMetadata(parsed);
  if (!validated.error && validated.summary.results.length > 0) {
    return {
      code: 1,
      receipt: {
        status: 'degraded',
        ...context,
        ...validated.summary,
        reason: 'CodeScene reported Code Health degradations or warnings.',
      },
    };
  }
  return errorOutcome(classifyFailure(res), context);
}

function runDelta(bin, opts, cliVersion) {
  const invocation = buildDeltaInvocation(opts);
  if (invocation.error) {
    return { code: 1, receipt: { status: 'failed', mode: opts.mode, cliVersion, reason: invocation.error } };
  }
  const context = { ...invocation.context, cliVersion };
  const res = runCommand(bin, invocation.args);
  const parsed = parseJsonSafe(res.stdout);
  if (res.status !== 0) {
    return evaluateNonZeroDelta(res, parsed, context);
  }
  const validated = parseDeltaMetadata(parsed);
  if (validated.error) {
    return { code: 1, receipt: { status: 'malformed', ...context, reason: validated.error } };
  }
  return evaluateCleanDelta(validated.summary, context);
}

function validateReviewPayload(parsed) {
  if (!isPlainObject(parsed)) {
    return { error: 'Expected JSON object from CodeScene file review.' };
  }
  if (!isValidCodeHealthScore(parsed.score) || !Array.isArray(parsed.review)) {
    return { error: 'Malformed CodeScene file review JSON (requires finite score 1..10 and review array).' };
  }
  if (!isNonEmptyString(parsed.path)) {
    return { error: 'Malformed CodeScene file review JSON (missing path string).' };
  }
  return {
    review: { path: parsed.path, score: parsed.score, findingsCount: parsed.review.length },
  };
}

function reviewSingleFile(bin, file) {
  const res = runCommand(bin, ['review', file, '--output-format', 'json']);
  if (res.status !== 0) {
    return { error: classifyFailure(res) };
  }
  const parsed = parseJsonSafe(res.stdout);
  const validated = validateReviewPayload(parsed);
  if (validated.error) {
    return { error: { status: 'malformed', code: 1, reason: `${file}: ${validated.error}` } };
  }
  return { review: validated.review };
}

function buildPartialReviewError(error, reviews, totalFiles, context) {
  const hasFindings = reviews.some((item) => item.findingsCount > 0);
  const status = hasFindings ? 'degraded' : error.status;
  const code = hasFindings ? 1 : error.code;
  return {
    code,
    receipt: {
      status,
      ...context,
      eligibleFiles: totalFiles,
      checkedFiles: reviews.length,
      reviews,
      reason: error.reason,
    },
  };
}

function summarizeFileReviews(reviews, context) {
  const hasFindings = reviews.some((item) => item.findingsCount > 0);
  return {
    code: hasFindings ? 1 : 0,
    receipt: {
      status: hasFindings ? 'degraded' : 'clean',
      ...context,
      eligibleFiles: reviews.length,
      checkedFiles: reviews.length,
      reviews,
      reason: hasFindings ? 'One or more reviewed files have Code Health findings.' : undefined,
    },
  };
}

function runFileReviews(bin, files, cliVersion) {
  const context = { mode: 'files', cliVersion, headSha: runGit(['rev-parse', 'HEAD']) };
  if (files.length === 0) {
    return { code: 1, receipt: { status: 'failed', ...context, reason: 'No file paths provided for --mode files.' } };
  }
  const reviews = [];
  for (const file of files) {
    const entry = reviewSingleFile(bin, file);
    if (entry.error) {
      return buildPartialReviewError(entry.error, reviews, files.length, context);
    }
    reviews.push(entry.review);
  }
  return summarizeFileReviews(reviews, context);
}

function detectCliVersion(bin) {
  const res = runCommand(bin, ['version']);
  if (res.status !== 0) return { error: classifyFailure(res) };
  const line = res.stdout.trim().split('\n')[0] || '';
  if (!line) {
    return { error: { status: 'malformed', code: 1, reason: 'CodeScene CLI version output was empty.' } };
  }
  return { cliVersion: line };
}

function executePreflight(opts) {
  if (!VALID_MODES.has(opts.mode)) {
    return { code: 1, receipt: { status: 'failed', mode: opts.mode, reason: `Unsupported mode: ${opts.mode}` } };
  }
  const bin = process.env.CODESCENE_BIN || 'cs';
  const versionCheck = detectCliVersion(bin);
  if (versionCheck.error) return errorOutcome(versionCheck.error, { mode: opts.mode, cliVersion: null });
  return opts.mode === 'files'
    ? runFileReviews(bin, opts.files, versionCheck.cliVersion)
    : runDelta(bin, opts, versionCheck.cliVersion);
}

const options = parseOptions(process.argv.slice(2));
const outcome = executePreflight(options);
emitReceipt(outcome.receipt, options.json);
process.exitCode = resolveExitCode(outcome.code, options.allowUnavailable);
