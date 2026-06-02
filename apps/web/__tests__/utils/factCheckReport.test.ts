import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadFactCheckReport } from '../../utils/factCheckReport';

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
});
