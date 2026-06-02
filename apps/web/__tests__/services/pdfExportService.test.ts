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

vi.mock('html2canvas', () => ({
  default: vi.fn(async () => ({
    width: 800,
    height: 600,
    toDataURL: () => 'data:image/png;base64,abc',
  })),
}));

import { exportFactCheckPDF, exportChatPDF, exportElementPDF } from '../../services/pdfExportService';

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

  it('exports element screenshot PDF via html2canvas', async () => {
    const element = document.createElement('div');
    element.textContent = 'Threat matrix';

    await exportElementPDF(element, 'Threat Matrix');

    expect(save).toHaveBeenCalledWith('DisinfoDesk_Threat_Matrix.pdf');
    expect(mockDoc.addImage).toHaveBeenCalled();
  });
});
