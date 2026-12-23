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

  it("keeps stable release references and localized What's New entries aligned", () => {
    const changelog = readFileSync(join(REPO_ROOT, 'CHANGELOG.md'), 'utf8');
    const latestRelease = changelog.match(/^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/m);
    if (!latestRelease) throw new Error('CHANGELOG.md has no stable release entry');
    const [, version, date] = latestRelease;
    const readme = readFileSync(join(REPO_ROOT, 'README.md'), 'utf8');
    const citation = readFileSync(join(REPO_ROOT, 'CITATION.cff'), 'utf8');
    const english = JSON.parse(readFileSync(join(REPO_ROOT, 'apps/web/locales/en/whatsNew.json'), 'utf8'));
    const german = JSON.parse(readFileSync(join(REPO_ROOT, 'apps/web/locales/de/whatsNew.json'), 'utf8'));

    expect(readme).toContain(`**Stable release: v${version}**, published ${date}.`);
    expect(readme).toContain('https://github.com/qnbs/DisinfoDesk/releases/latest');
    expect(readme).toContain(`/releases/tag/v${version}`);
    expect(readme).not.toMatch(/pre-release preview|currently marked \*Latest\*/i);
    expect(citation).toContain(`version: "${version}"`);
    expect(citation).toContain(`date-released: "${date}"`);
    const releaseAssets = [
      'DisinfoDesk_' + version + '_amd64.deb',
      'DisinfoDesk_' + version + '_amd64.AppImage',
      'DisinfoDesk_' + version + '_x64-setup.exe',
      'DisinfoDesk_' + version + '_aarch64.dmg',
      'DisinfoDesk_' + version + '_x64.dmg',
      'DisinfoDesk_' + version + '_web-root.tar.gz',
      'SHA256SUMS',
      'sbom-javascript.spdx.json',
      'sbom-rust.spdx.json',
    ];
    for (const asset of releaseAssets) {
      expect(readme).toContain(asset);
      expect(readme).toContain(`/releases/download/v${version}/${asset}`);
    }
    expect(english.entries[0]).toMatchObject({ version, date });
    expect(german.entries[0]).toMatchObject({ version, date });
    expect(english.entries.map(({ version: entryVersion }: { version: string }) => entryVersion))
      .toEqual(german.entries.map(({ version: entryVersion }: { version: string }) => entryVersion));
  });

  it('detects seeded docs drift and non-visible PR headings', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'disinfodesk-docs-drift-'));
    try {
      for (const rel of [
        'package.json',
        '.node-version',
        'rust-toolchain.toml',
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

      // A skill that Claude Code cannot find, because the link is missing.
      mkdirSync(join(scratch, '.agents/skills/unlinked'), { recursive: true });
      // A second version that exists only for Claude Code.
      mkdirSync(join(scratch, '.claude/skills/copy'), { recursive: true });

      // Seed budget and instruction drift, including a missing required PR qualification section.
      const mutatedBudget = JSON.parse(readFileSync(join(scratch, 'budget.json'), 'utf8'));
      mutatedBudget[0].resourceSizes[0].budget = 999;
      writeFileSync(join(scratch, 'budget.json'), JSON.stringify(mutatedBudget));

      const mutatedLhci = JSON.parse(readFileSync(join(scratch, 'lighthouserc.json'), 'utf8'));
      mutatedLhci.ci.assert.assertions['first-contentful-paint'] = ['off', { maxNumericValue: 3500 }];
      writeFileSync(join(scratch, 'lighthouserc.json'), JSON.stringify(mutatedLhci));

      writeFileSync(join(scratch, 'CLAUDE.md'), `${readFileSync(join(scratch, 'CLAUDE.md'), 'utf8')}\npackages/ai-core\n`);
      writeFileSync(join(scratch, 'rust-toolchain.toml'), '[toolchain]\nchannel = "1.99.9"\nprofile = "minimal"\n');
      const templatePath = join(scratch, '.github/PULL_REQUEST_TEMPLATE.md');
      const originalTemplate = readFileSync(templatePath, 'utf8');
      writeFileSync(
        templatePath,
        originalTemplate.replace('## Review Disposition', '<!--\n## Review Disposition\n-->'),
      );

      const commentErrors = collectDocsDrift(scratch);
      expect(commentErrors.some((e: string) => e.includes('packages/ai-core'))).toBe(true);
      expect(commentErrors).toContain('.claude/skills/unlinked must be a link to ../../.agents/skills/unlinked');
      expect(commentErrors).toContain('.claude/skills/copy must be a link to ../../.agents/skills/copy');
      expect(commentErrors.some((e: string) => e.includes('Budget drift for resource "script"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('Missing or disabled Lighthouse assertion for timing "first-contentful-paint"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('.github/PULL_REQUEST_TEMPLATE.md missing required section "## Review Disposition"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('.github/workflows/tauri.yml does not pin Rust "toolchain: 1.99.9"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('.github/workflows/tauri-smoke.yml does not pin Rust "toolchain: 1.99.9"'))).toBe(true);
      expect(commentErrors.some((e: string) => e.includes('docs/CANONICAL_FACTS.md missing rust-toolchain.toml channel (1.99.9)'))).toBe(true);

      // A stale comment mentioning the expected toolchain must not mask a drifted active input.
      const smokePath = join(scratch, '.github/workflows/tauri-smoke.yml');
      writeFileSync(
        smokePath,
        `${readFileSync(smokePath, 'utf8')}\n# toolchain: 1.99.9\n`,
      );
      const commentMaskErrors = collectDocsDrift(scratch);
      expect(commentMaskErrors.some((e: string) => e.includes('.github/workflows/tauri-smoke.yml does not pin Rust "toolchain: 1.99.9"'))).toBe(true);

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
