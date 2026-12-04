// @vitest-environment node
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collectDocsDrift } from '../../../../scripts/ci/check-docs.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '../../../..');

describe('Canonical docs and Lighthouse budget drift guard (A-04, A-23)', () => {
  it('passes on the current repository tree', () => {
    expect(collectDocsDrift(REPO_ROOT)).toEqual([]);
  });

  it('detects seeded docs drift and non-visible PR headings', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'disinfodesk-docs-drift-'));
    try {
      for (const rel of [
        'package.json',
        '.node-version',
        'budget.json',
        'lighthouserc.json',
        'AGENTS.md',
        'CLAUDE.md',
        '.github/copilot-instructions.md',
        '.github/PULL_REQUEST_TEMPLATE.md',
        'docs/CANONICAL_FACTS.md',
        'apps/web/types/state.ts',
      ]) {
        const dest = join(scratch, rel);
        mkdirSync(resolve(dest, '..'), { recursive: true });
        cpSync(join(REPO_ROOT, rel), dest);
      }
      cpSync(join(REPO_ROOT, 'packages'), join(scratch, 'packages'), { recursive: true });
      cpSync(join(REPO_ROOT, '.github/workflows'), join(scratch, '.github/workflows'), { recursive: true });
      cpSync(join(REPO_ROOT, 'apps/web/locales'), join(scratch, 'apps/web/locales'), { recursive: true });

      // Seed budget and instruction drift, including a missing required PR qualification section.
      const mutatedBudget = JSON.parse(readFileSync(join(scratch, 'budget.json'), 'utf8'));
      mutatedBudget[0].resourceSizes[0].budget = 999;
      writeFileSync(join(scratch, 'budget.json'), JSON.stringify(mutatedBudget));

      const mutatedLhci = JSON.parse(readFileSync(join(scratch, 'lighthouserc.json'), 'utf8'));
      mutatedLhci.ci.assert.assertions['first-contentful-paint'] = ['off', { maxNumericValue: 3500 }];
      writeFileSync(join(scratch, 'lighthouserc.json'), JSON.stringify(mutatedLhci));

      writeFileSync(join(scratch, 'CLAUDE.md'), `${readFileSync(join(scratch, 'CLAUDE.md'), 'utf8')}\npackages/ai-core\n`);
      const templatePath = join(scratch, '.github/PULL_REQUEST_TEMPLATE.md');
      const originalTemplate = readFileSync(templatePath, 'utf8');
      writeFileSync(
        templatePath,
        originalTemplate.replace('## Review Disposition', '<!--\n## Review Disposition\n-->'),
      );

      const commentErrors = collectDocsDrift(scratch);
      expect(commentErrors.some((e: string) => e.includes('packages/ai-core'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('Budget drift for resource "script"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('Missing or disabled Lighthouse assertion for timing "first-contentful-paint"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('.github/PULL_REQUEST_TEMPLATE.md missing required section "## Review Disposition"'))).toBe(true);

      writeFileSync(
        templatePath,
        originalTemplate.replace('## Review Disposition', '```md\n## Review Disposition\n```'),
      );
      const fencedErrors = collectDocsDrift(scratch);
      expect(fencedErrors.some((e: string) => e.includes('.github/PULL_REQUEST_TEMPLATE.md missing required section "## Review Disposition"'))).toBe(true);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});
