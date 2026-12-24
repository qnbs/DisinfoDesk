import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { FactCheckReport } from '../../utils/factCheckReport';

const save = vi.fn();
const splitTextToSize = vi.fn((text: string) => [text]);
const mockDoc = {
  setFillColor: vi.fn(),
  rect: vi.fn(),
  roundedRect: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  setTextColor: vi.fn(),
  text: vi.fn(),
  textWithLink: vi.fn(),
  addPage: vi.fn(),
  addImage: vi.fn(),
  splitTextToSize,
  save,
};

vi.mock('jspdf', () => ({
  default: class MockJsPDF {
    constructor(_opts?: unknown) {
      Object.assign(this, mockDoc);
    }
  },
}));

import { exportFactCheckPDF, exportChatPDF } from '../../services/pdfExportService';

const sampleReport: FactCheckReport = {
  generatedAt: '2026-06-02T12:00:00.000Z',
  reportType: 'THEORY',
  id: 'theory-1',
  title: 'Sample Fact Check',
  language: 'de',
  summary: 'Executive summary line.',
  findings: ['Finding one', 'Finding two'],
  references: [{ title: 'WHO', url: 'https://example.org/who', sourceType: 'WEB' }],
  disclaimer: 'AI-generated content for educational use.',
};

describe('pdfExportService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exports fact-check PDF with sanitized filename', async () => {
    await exportFactCheckPDF(sampleReport);
    expect(save).toHaveBeenCalledWith('DisinfoDesk_FactCheck_Sample_Fact_Check.pdf');
    expect(mockDoc.text).toHaveBeenCalled();
  });

  it('never lists unverified suggestions under REFERENCES or links them', async () => {
    const texts: string[] = [];
    mockDoc.text.mockImplementation((value: string | string[]) => { texts.push(...[value].flat()); });
    await exportFactCheckPDF({
      ...sampleReport,
      references: [
        { title: 'Grounded page', url: 'https://example.org/a', sourceType: 'WEB', provenance: 'RETRIEVED' },
        { title: 'Invented study', url: 'https://example.org/b', provenance: 'SUGGESTED' },
        { title: 'Legacy entry', url: 'https://example.org/c', sourceType: 'ACADEMIC' },
        { title: '[Generated locally]', sourceType: 'LOCAL', provenance: 'NOTICE' },
      ],
    });
    const refs = texts.indexOf('REFERENCES');
    const leads = texts.findIndex((line) => line.startsWith('UNGEPR'));
    expect(refs).toBeGreaterThan(-1);
    expect(leads).toBeGreaterThan(texts.indexOf('• Grounded page'));
    expect(texts.indexOf('• Invented study')).toBeGreaterThan(leads);
    expect(texts.indexOf('• Legacy entry')).toBeGreaterThan(leads);
    const notice = texts.findIndex((line) => line.startsWith('APP-HINWEIS'));
    expect(notice).toBeGreaterThan(texts.indexOf('• Legacy entry'));
    expect(texts.indexOf('• [Generated locally]')).toBeGreaterThan(notice);
    expect(mockDoc.textWithLink.mock.calls.map(([url]) => url)).toEqual(['https://example.org/a']);
  });

  it('exports chat session transcript PDF', async () => {
    await exportChatPDF(
      [
        { role: 'user', text: 'Question?', timestamp: Date.now() },
        { role: 'model', text: 'Answer.' },
      ],
      'Session Alpha',
    );

    expect(save).toHaveBeenCalledWith(expect.stringMatching(/^DisinfoDesk_Chat_\d+\.pdf$/));
    expect(mockDoc.roundedRect).toHaveBeenCalled();
  });

  it('names the model of a reply, but not for a message of the app', async () => {
    const madeBy = { provider: 'openrouter', model: 'a/m', host: 'Example Host', costUsd: 0.002 } as const;
    await exportChatPDF([{ role: 'model', text: 'Answer.', madeBy }, { role: 'model', text: 'Stopped.', origin: 'system', madeBy }]);
    const printed = mockDoc.text.mock.calls.flatMap(([text]) => text);
    expect(printed).toContain('DR. VERITAS · Model: a/m (OpenRouter) · Host: Example Host · Reported cost: $0.002');
    expect(printed).toContain('DR. VERITAS');
  });

  it('wraps a long model name and moves the text of the message down', async () => {
    const positionOf = (wanted: string): number => mockDoc.text.mock.calls.find(([text]) => [text].flat().includes(wanted))?.[2];
    const madeBy = { provider: 'ollama', model: 'w'.repeat(200) } as const;
    await exportChatPDF([{ role: 'model', text: 'Answer.', madeBy }]);
    const short = positionOf('Answer.');
    const [, , , height] = mockDoc.roundedRect.mock.calls[0];
    mockDoc.text.mockClear();
    mockDoc.roundedRect.mockClear();
    splitTextToSize.mockImplementation((text: string) => (text.startsWith('DR.') ? ['DR. VERITAS', 'www', 'www'] : [text]));
    await exportChatPDF([{ role: 'model', text: 'Answer.', madeBy }]);
    splitTextToSize.mockImplementation((text: string) => [text]);
    expect(positionOf('Answer.') - short).toBe(5);
    expect(mockDoc.roundedRect.mock.calls[0][3] - height).toBe(5);
  });
});
