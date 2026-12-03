// Checks canonical repository docs and performance budget files against the live tree.
// Usage: node scripts/ci/check-docs.mjs
/* global console */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));

/**
 * @param {string} [root]
 * @returns {string[]} List of drift violations (empty when in sync).
 */
export function collectDocsDrift(root = ROOT) {
  const errors = [];
  /** @param {string} rel */
  const readFrom = (rel) => readFileSync(join(root, rel), 'utf8');

  const pkg = JSON.parse(readFrom('package.json'));
  const nodeVersion = readFrom('.node-version').trim();
  const canonical = readFrom('docs/CANONICAL_FACTS.md');
  const claude = readFrom('CLAUDE.md');
  const copilot = readFrom('.github/copilot-instructions.md');
  const agents = readFrom('AGENTS.md');

  // 1. AIProvider union parity
  const stateTs = readFrom('apps/web/types/state.ts');
  const providerMatch = /export\s+type\s+AIProvider\s*=\s*([^;]+);/.exec(stateTs);
  if (!providerMatch) {
    errors.push('Could not parse AIProvider union from apps/web/types/state.ts');
  } else {
    const providers = [...providerMatch[1].matchAll(/'([^']+)'/g)].map(([, p]) => p);
    const expectedUnion = providers.map((p) => `'${p}'`).join(' | ');
    if (!canonical.includes(expectedUnion)) {
      errors.push(`docs/CANONICAL_FACTS.md missing exact AIProvider union: ${expectedUnion}`);
    }
    if (!claude.includes(expectedUnion)) {
      errors.push(`CLAUDE.md missing exact AIProvider union: ${expectedUnion}`);
    }
    if (!copilot.includes(expectedUnion)) {
      errors.push(`.github/copilot-instructions.md missing exact AIProvider union: ${expectedUnion}`);
    }
    for (const provider of providers) {
      if (!agents.includes(`\`${provider}\``)) {
        errors.push(`AGENTS.md missing AI provider \`${provider}\``);
      }
    }
  }

  // 2. Removed/non-existent paths must not be claimed as current in active agent instructions
  const forbiddenClaims = [
    { file: 'CLAUDE.md', text: claude, tokens: ['packages/ai-core', 'localFallbackService.ts', 'vendor-transformers', 'codeql.yml'] },
    { file: '.github/copilot-instructions.md', text: copilot, tokens: ['packages/ai-core', 'localFallbackService.ts', 'vendor-transformers', 'codeql.yml'] },
  ];
  for (const { file, text, tokens } of forbiddenClaims) {
    for (const token of tokens) {
      if (text.includes(token)) {
        errors.push(`${file} still references removed path/artifact "${token}"`);
      }
    }
  }

  // 3. Workspace packages parity
  const actualPackages = readdirSync(join(root, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `packages/${entry.name}`)
    .sort();
  for (const pkgPath of actualPackages) {
    if (!canonical.includes(`\`${pkgPath}\``)) {
      errors.push(`docs/CANONICAL_FACTS.md missing workspace package \`${pkgPath}\``);
    }
  }

  // 4. Workflows listed in CANONICAL_FACTS.md exist and match .github/workflows/*.yml
  const actualWorkflows = readdirSync(join(root, '.github/workflows'))
    .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
    .sort();
  for (const wf of actualWorkflows) {
    if (!canonical.includes(`\`${wf}\``)) {
      errors.push(`docs/CANONICAL_FACTS.md missing workflow \`${wf}\``);
    }
  }
  const listedWorkflows = [...canonical.matchAll(/^- `([a-z0-9_-]+\.ya?ml)`$/gm)].map(([, wf]) => wf);
  for (const wf of listedWorkflows) {
    if (!existsSync(join(root, '.github/workflows', wf))) {
      errors.push(`docs/CANONICAL_FACTS.md lists non-existent workflow .github/workflows/${wf}`);
    }
  }

  // 5. Locale namespace counts
  const deNamespaces = readdirSync(join(root, 'apps/web/locales/de')).filter((f) => f.endsWith('.json')).length;
  const enNamespaces = readdirSync(join(root, 'apps/web/locales/en')).filter((f) => f.endsWith('.json')).length;
  if (deNamespaces !== enNamespaces) {
    errors.push(`Locale namespace count mismatch: de=${deNamespaces}, en=${enNamespaces}`);
  }
  if (!canonical.includes(`\`${deNamespaces}\` JSON files per locale`)) {
    errors.push(`docs/CANONICAL_FACTS.md namespace count does not match live count (${deNamespaces})`);
  }
  if (!copilot.includes(`${deNamespaces} namespaces`)) {
    errors.push(`.github/copilot-instructions.md namespace count does not match live count (${deNamespaces})`);
  }

  // 6. Toolchain parity (.node-version, packageManager, devEngines.runtime)
  if (!canonical.includes(`\`${nodeVersion}\``)) {
    errors.push(`docs/CANONICAL_FACTS.md missing .node-version (${nodeVersion})`);
  }
  if (!canonical.includes(`\`${pkg.packageManager}\``)) {
    errors.push(`docs/CANONICAL_FACTS.md missing packageManager (${pkg.packageManager})`);
  }
  const runtimeSpec = pkg.devEngines?.runtime?.version;
  const escapedRuntimeSpec = runtimeSpec?.replaceAll('|', '\\|');
  if (runtimeSpec && !canonical.includes(runtimeSpec) && !canonical.includes(escapedRuntimeSpec)) {
    errors.push(`docs/CANONICAL_FACTS.md missing devEngines.runtime (${runtimeSpec})`);
  }

  // 7. Budget consistency: budget.json <-> lighthouserc.json (A-23)
  const budgetEntries = JSON.parse(readFrom('budget.json'));
  const lhci = JSON.parse(readFrom('lighthouserc.json'));
  const assertions = lhci?.ci?.assert?.assertions ?? {};
  const budget = budgetEntries[0];
  for (const timing of budget?.timings ?? []) {
    const assertion = assertions[timing.metric];
    const maxVal = Array.isArray(assertion) ? assertion[1]?.maxNumericValue : undefined;
    if (maxVal !== undefined && maxVal !== timing.budget) {
      errors.push(`Budget drift for timing "${timing.metric}": budget.json=${timing.budget}, lighthouserc.json=${maxVal}`);
    }
  }
  for (const resource of budget?.resourceSizes ?? []) {
    const key = `resource-summary:${resource.resourceType}:size`;
    const assertion = assertions[key];
    const maxBytes = Array.isArray(assertion) ? assertion[1]?.maxNumericValue : undefined;
    const expectedBytes = resource.budget * 1000;
    if (maxBytes !== undefined && maxBytes !== expectedBytes) {
      errors.push(`Budget drift for resource "${resource.resourceType}": budget.json=${resource.budget}KB (${expectedBytes}B), lighthouserc.json=${maxBytes}B`);
    }
  }

  return errors;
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
