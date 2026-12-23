// Checks canonical repository docs and performance budget files against the live tree.
// Usage: node scripts/ci/check-docs.mjs
/* global console */
import { existsSync, readFileSync, readdirSync, readlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

const REMOVED_DOC_TOKENS = [
  'packages/ai-core',
  'localFallbackService.ts',
  'vendor-transformers',
  'codeql.yml',
];

const REQUIRED_PR_TEMPLATE_SECTIONS = [
  '## Exact-Head Qualification',
  '## Review Disposition',
  '## Screenshots / Recordings',
];

/** @param {string} template @returns {Set<string>} */
function visibleTemplateHeadings(template) {
  const visibleTemplate = template.replace(
    /<!--[\s\S]*?(?:-->|$)/g,
    (comment) => comment.replace(/[^\r\n]/g, ''),
  );
  return new Set(
    collectMarkdownHeadings(visibleTemplate),
  );
}

/** @param {string} line @param {string} fence @returns {boolean} */
function isMarkdownFenceClose(line, fence) {
  const closingFence = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)?.[1];
  return Boolean(closingFence && closingFence[0] === fence[0] && closingFence.length >= fence.length);
}

/** @param {string} template @returns {string[]} */
function collectMarkdownHeadings(template) {
  const headings = [];
  let activeFence = '';
  for (const line of template.split(/\r?\n/)) {
    const openingFence = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (activeFence) {
      if (isMarkdownFenceClose(line, activeFence)) activeFence = '';
      continue;
    }
    if (openingFence) {
      activeFence = openingFence;
      continue;
    }
    if (/^(?: {4}|\t)/.test(line)) continue;
    if (/^ {0,3}#{1,6}[ \t]+.+$/.test(line)) headings.push(line.trim());
  }
  return headings;
}

/** @param {string} template @returns {string[]} */
function checkPullRequestTemplate(template) {
  const visibleHeadings = visibleTemplateHeadings(template);
  return REQUIRED_PR_TEMPLATE_SECTIONS
    .filter((section) => !visibleHeadings.has(section))
    .map((section) => `.github/PULL_REQUEST_TEMPLATE.md missing required section "${section}"`);
}

/**
 * @param {string} stateTs
 * @param {{ canonical: string; claude: string; copilot: string; agents: string }} docs
 * @returns {string[]}
 */
function checkProviderParity(stateTs, docs) {
  const providerMatch = /export\s+type\s+AIProvider\s*=\s*([^;]+);/.exec(stateTs);
  if (!providerMatch) {
    return ['Could not parse AIProvider union from apps/web/types/state.ts'];
  }
  const providers = [...providerMatch[1].matchAll(/'([^']+)'/g)].map(([, p]) => p);
  const expectedUnion = providers.map((p) => `'${p}'`).join(' | ');
  const unionDocs = [
    ['docs/CANONICAL_FACTS.md', docs.canonical],
    ['CLAUDE.md', docs.claude],
    ['.github/copilot-instructions.md', docs.copilot],
  ];
  const errors = unionDocs
    .filter(([, text]) => !text.includes(expectedUnion))
    .map(([file]) => `${file} missing exact AIProvider union: ${expectedUnion}`);
  const missingInAgents = providers
    .filter((provider) => !docs.agents.includes(`\`${provider}\``))
    .map((provider) => `AGENTS.md missing AI provider \`${provider}\``);
  return [...errors, ...missingInAgents];
}

/**
 * @param {Array<[string, string]>} targets
 * @returns {string[]}
 */
function checkForbiddenClaims(targets) {
  return targets.flatMap(([file, text]) =>
    REMOVED_DOC_TOKENS
      .filter((token) => text.includes(token))
      .map((token) => `${file} still references removed path/artifact "${token}"`),
  );
}

/**
 * @param {string} root
 * @param {string} canonical
 * @returns {string[]}
 */
function checkPackagesAndWorkflows(root, canonical) {
  const actualPackages = readdirSync(join(root, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `packages/${entry.name}`)
    .sort();
  const missingPackages = actualPackages
    .filter((pkgPath) => !canonical.includes(`\`${pkgPath}\``))
    .map((pkgPath) => `docs/CANONICAL_FACTS.md missing workspace package \`${pkgPath}\``);

  const actualWorkflows = readdirSync(join(root, '.github/workflows'))
    .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
    .sort();
  const missingWorkflows = actualWorkflows
    .filter((wf) => !canonical.includes(`\`${wf}\``))
    .map((wf) => `docs/CANONICAL_FACTS.md missing workflow \`${wf}\``);

  const staleWorkflows = [...canonical.matchAll(/^- `([a-z0-9_-]+\.ya?ml)`$/gm)]
    .map(([, wf]) => wf)
    .filter((wf) => !existsSync(join(root, '.github/workflows', wf)))
    .map((wf) => `docs/CANONICAL_FACTS.md lists non-existent workflow .github/workflows/${wf}`);

  return [...missingPackages, ...missingWorkflows, ...staleWorkflows];
}

/**
 * @param {string} root
 * @param {string} canonical
 * @param {string} copilot
 * @returns {string[]}
 */
function checkLocaleNamespaces(root, canonical, copilot) {
  const errors = [];
  const deCount = readdirSync(join(root, 'apps/web/locales/de')).filter((f) => f.endsWith('.json')).length;
  const enCount = readdirSync(join(root, 'apps/web/locales/en')).filter((f) => f.endsWith('.json')).length;
  if (deCount !== enCount) {
    errors.push(`Locale namespace count mismatch: de=${deCount}, en=${enCount}`);
  }
  if (!canonical.includes(`\`${deCount}\` JSON files per locale`)) {
    errors.push(`docs/CANONICAL_FACTS.md namespace count does not match live count (${deCount})`);
  }
  if (!copilot.includes(`${deCount} namespaces`)) {
    errors.push(`.github/copilot-instructions.md namespace count does not match live count (${deCount})`);
  }
  return errors;
}

/**
 * @param {string} rustToolchain
 * @param {string} canonical
 * @param {Array<[string, string]>} workflows
 * @returns {string[]}
 */
function checkRustToolchainParity(rustToolchain, canonical, workflows) {
  const channelMatch = /^\s*channel\s*=\s*"([^"]+)"\s*$/m.exec(rustToolchain);
  if (!channelMatch) {
    return ['Could not parse channel from rust-toolchain.toml'];
  }
  const channel = channelMatch[1];
  const errors = [];
  if (!canonical.includes(`\`${channel}\``)) {
    errors.push(`docs/CANONICAL_FACTS.md missing rust-toolchain.toml channel (${channel})`);
  }
  const expectedLine = `toolchain: ${channel}`;
  for (const [file, text] of workflows) {
    const pinned = [...text.matchAll(/^[ \t]+toolchain:[ \t]*(\S+)[ \t]*(?:#.*)?$/gm)].map(([, v]) => v);
    if (pinned.length === 0 || pinned.some((value) => value !== channel)) {
      errors.push(`${file} does not pin Rust "${expectedLine}" (rust-toolchain.toml=${channel})`);
    }
  }
  return errors;
}

/**
 * @param {string} canonical
 * @param {string} nodeVersion
 * @param {{ packageManager?: string; devEngines?: { runtime?: { version?: string } } }} pkg
 * @returns {string[]}
 */
function checkToolchainParity(canonical, nodeVersion, pkg) {
  const errors = [];
  if (!canonical.includes(`\`${nodeVersion}\``)) {
    errors.push(`docs/CANONICAL_FACTS.md missing .node-version (${nodeVersion})`);
  }
  if (pkg.packageManager && !canonical.includes(`\`${pkg.packageManager}\``)) {
    errors.push(`docs/CANONICAL_FACTS.md missing packageManager (${pkg.packageManager})`);
  }
  const runtimeSpec = pkg.devEngines?.runtime?.version;
  const hasRuntimeSpec =
    !runtimeSpec ||
    canonical.includes(runtimeSpec) ||
    canonical.includes(runtimeSpec.replaceAll('|', '\\|'));
  if (!hasRuntimeSpec) {
    errors.push(`docs/CANONICAL_FACTS.md missing devEngines.runtime (${runtimeSpec})`);
  }
  return errors;
}

const SYNCED_LHCI_RESOURCES = new Set(['script', 'total']);

/**
 * @param {Record<string, unknown>} assertions
 * @param {string} key
 * @returns {number | undefined}
 */
function assertionLimit(assertions, key) {
  const entry = assertions[key];
  if (!Array.isArray(entry) || entry[0] === 'off') return undefined;
  const opts = entry[1];
  return typeof opts?.maxNumericValue === 'number' ? opts.maxNumericValue : undefined;
}

/**
 * @param {string} kind
 * @param {string} name
 * @param {string} expectedLabel
 * @param {number | undefined} actual
 * @returns {string}
 */
function formatBudgetError(kind, name, expectedLabel, actual) {
  if (actual === undefined) {
    return `Missing or disabled Lighthouse assertion for ${kind} "${name}" (${expectedLabel})`;
  }
  return `Budget drift for ${kind} "${name}": ${expectedLabel}, lighthouserc.json=${actual}`;
}

/**
 * @param {Array<{ metric: string; budget: number }>} timings
 * @param {Record<string, unknown>} assertions
 * @returns {string[]}
 */
function checkTimingBudgets(timings, assertions) {
  const errors = [];
  for (const { metric, budget } of timings) {
    const actual = assertionLimit(assertions, metric);
    if (actual !== budget) {
      errors.push(formatBudgetError('timing', metric, `budget.json=${budget}`, actual));
    }
  }
  return errors;
}

/**
 * @param {Array<{ resourceType: string; budget: number }>} resources
 * @param {Record<string, unknown>} assertions
 * @returns {string[]}
 */
function checkResourceBudgets(resources, assertions) {
  const errors = [];
  for (const { resourceType, budget } of resources) {
    const expected = budget * 1000;
    const actual = assertionLimit(assertions, `resource-summary:${resourceType}:size`);
    const missingRequired = actual === undefined && SYNCED_LHCI_RESOURCES.has(resourceType);
    const mismatchedValue = actual !== undefined && actual !== expected;
    if (missingRequired || mismatchedValue) {
      errors.push(formatBudgetError('resource', resourceType, `budget.json=${budget}KB (${expected}B)`, actual));
    }
  }
  return errors;
}

/**
 * @param {Array<{ timings?: Array<{ metric: string; budget: number }>; resourceSizes?: Array<{ resourceType: string; budget: number }> }>} budgetEntries
 * @param {{ ci?: { assert?: { assertions?: Record<string, unknown> } } }} lhci
 * @returns {string[]}
 */
function checkLighthouseBudgets(budgetEntries, lhci) {
  const assertions = lhci?.ci?.assert?.assertions ?? {};
  const budget = budgetEntries[0];
  return [
    ...checkTimingBudgets(budget?.timings ?? [], assertions),
    ...checkResourceBudgets(budget?.resourceSizes ?? [], assertions),
  ];
}

/**
 * Skills have one version, in `.agents/skills/`. Claude Code looks for them in `.claude/skills/`, where each is a link.
 * @param {string} root
 * @returns {string[]}
 */
function checkSkillLinks(root) {
  /** @param {string} name */
  const targetOf = (name) => {
    try {
      return readlinkSync(join(root, '.claude/skills', name));
    } catch {
      return null;
    }
  };
  /** @param {string} dir */
  const namesIn = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)) : []);
  const skills = namesIn('.agents/skills');
  const strays = namesIn('.claude/skills').filter((name) => !skills.includes(name));
  return [...skills.filter((name) => targetOf(name) !== `../../.agents/skills/${name}`), ...strays]
    .map((name) => `.claude/skills/${name} must be a link to ../../.agents/skills/${name}`);
}

/**
 * @param {string} [root]
 * @returns {string[]} List of drift violations (empty when in sync).
 */
export function collectDocsDrift(root = ROOT) {
  /** @param {string} rel */
  const readFrom = (rel) => readFileSync(join(root, rel), 'utf8');
  const docs = {
    canonical: readFrom('docs/CANONICAL_FACTS.md'),
    claude: readFrom('CLAUDE.md'),
    copilot: readFrom('.github/copilot-instructions.md'),
    agents: readFrom('AGENTS.md'),
  };
  const pkg = JSON.parse(readFrom('package.json'));
  const nodeVersion = readFrom('.node-version').trim();
  const rustToolchain = readFrom('rust-toolchain.toml');
  const rustWorkflows = [
    ['.github/workflows/tauri-smoke.yml', readFrom('.github/workflows/tauri-smoke.yml')],
    ['.github/workflows/tauri.yml', readFrom('.github/workflows/tauri.yml')],
  ];
  const budgetEntries = JSON.parse(readFrom('budget.json'));
  const lhci = JSON.parse(readFrom('lighthouserc.json'));

  return [
    ...checkProviderParity(readFrom('apps/web/types/state.ts'), docs),
    ...checkForbiddenClaims([['CLAUDE.md', docs.claude], ['.github/copilot-instructions.md', docs.copilot]]),
    ...checkPackagesAndWorkflows(root, docs.canonical),
    ...checkLocaleNamespaces(root, docs.canonical, docs.copilot),
    ...checkToolchainParity(docs.canonical, nodeVersion, pkg),
    ...checkRustToolchainParity(rustToolchain, docs.canonical, rustWorkflows),
    ...checkLighthouseBudgets(budgetEntries, lhci),
    ...checkSkillLinks(root),
    ...checkPullRequestTemplate(readFrom('.github/PULL_REQUEST_TEMPLATE.md')),
  ];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = collectDocsDrift();
  if (errors.length > 0) {
    for (const err of errors) console.error(`FAIL: ${err}`);
    process.exitCode = 1;
  } else {
    console.log('ok: canonical docs, agent instructions, and Lighthouse budgets are in sync');
  }
}
