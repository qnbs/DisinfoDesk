import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  downloadFactCheckMarkdown,
  downloadFactCheckReport,
  downloadSafeJson,
  formatFactCheckMarkdown,
  isSafeHttpUrl,
} from '../../utils/factCheckReport';

describe('factCheckReport', () => {
  beforeEach(() => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads sanitized JSON filename for theory reports', () => {
    const click = vi.fn();
    const anchor = { href: '', download: '', click } as unknown as HTMLAnchorElement;
    vi.spyOn(document, 'createElement').mockReturnValue(anchor);

    downloadFactCheckReport({
      generatedAt: '2026-06-02T00:00:00.000Z',
      reportType: 'THEORY',
      id: 'theory/01',
      title: 'Sample',
      language: 'de',
      findings: ['Finding A'],
      references: [{ title: 'Ref', sourceType: 'WEB' }],
    });

    expect(click).toHaveBeenCalledOnce();
    expect(anchor.download).toBe('fact-check-report-theory-theory-01.json');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock');
  });

  it('downloads sanitized Markdown filename and safe JSON filename', () => {
    const click = vi.fn();
    const anchor = { href: '', download: '', click } as unknown as HTMLAnchorElement;
    vi.spyOn(document, 'createElement').mockReturnValue(anchor);

    downloadFactCheckMarkdown({
      generatedAt: '2026-12-03T00:00:00.000Z',
      reportType: 'THEORY',
      id: 'moon/landing',
      title: 'Moon Landing',
      language: 'en',
      findings: ['Finding 1'],
      references: [],
    });
    expect(anchor.download).toBe('fact-check-report-theory-moon-landing.md');

    downloadSafeJson('analysis-ma/item 1', { ok: true });
    expect(anchor.download).toBe('analysis-ma-item-1.json');
  });

  it('validates only http/https URLs as safe links', () => {
    expect(isSafeHttpUrl('https://example.org/source')).toBe(true);
    expect(isSafeHttpUrl('http://example.org')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,hi')).toBe(false);
    expect(isSafeHttpUrl(undefined)).toBe(false);
  });

  it('formats available provenance in order, escapes it and omits empty or nonstring fields', () => {
    const markdown = formatFactCheckMarkdown({
      generatedAt: '2026-12-03T00:00:00.000Z', reportType: 'THEORY', id: 't1', title: 'Catalog',
      language: 'en', findings: [], references: [],
      metadata: {
        provider: '  ', model: 42, actualEngine: 'deterministic-heuristic', executionMode: 'heuristics-only',
        modelOrRuleVersion: 'rule [tag]\nnext', retrievalMode: 'curated-catalog', analysisId: 'snapshot-1',
      },
    });
    expect(markdown).toContain([
      '- **Execution Engine:** deterministic-heuristic',
      '- **Execution Mode:** heuristics-only',
      '- **Model or Rule Version:** rule \\[tag\\] next',
      '- **Retrieval Mode:** curated-catalog',
      '- **Analysis ID:** snapshot-1',
      '',
    ].join('\n'));
    expect(markdown).not.toMatch(/\*\*(Provider|Model):\*\*|## References|## Findings/);
  });

  it('formats Markdown with metadata, notes, safe/unsafe references, and disclaimer', () => {
    const md = formatFactCheckMarkdown({
      generatedAt: '2026-12-03T00:00:00.000Z',
      reportType: 'THEORY',
      id: 't1',
      title: 'Test Narrative',
      language: 'en',
      summary: 'Summary text.',
      findings: ['Claim 1'],
      references: [
        { title: 'Safe [Source]\nLine2', url: 'https://example.org/a(1)', sourceType: 'WEB', provenance: 'RETRIEVED' },
        { title: 'Unsafe Source', url: 'javascript:alert(1)', sourceType: 'WEB', provenance: 'SUGGESTED' },
      ],
      disclaimer: 'Auto-generated.',
      metadata: { provider: 'gemini', model: 'gemini-2.5-flash', notes: 'Check primary archive.' },
    });

    expect(md).toContain('# Test Narrative');
    expect(md).toContain('- **Build:** ');
    expect(md).toContain('- **Provider:** gemini');
    expect(md).toContain('## Researcher Notes');
    expect(md).toContain('Check primary archive.');
    expect(md).toContain('1. [Safe \\[Source\\] Line2](https://example.org/a%281%29) [RETRIEVED]');
    expect(md).toContain('2. Unsafe Source [SUGGESTED]');
    expect(md).not.toContain('javascript:');
    expect(md).toContain('> Auto-generated.');
  });
});
