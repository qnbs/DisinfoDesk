import { inflateSync } from 'node:zlib';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FactCheckReport } from '../../utils/factCheckReport';

// The real library, including its compression (fflate). Only saving the file is replaced.
const { saved } = vi.hoisted(() => ({ saved: [] as { name: string; pdf: string }[] }));
vi.mock('jspdf', async (original) => {
  const { jsPDF } = await original<typeof import('jspdf')>();
  return {
    jsPDF,
    default: function (options: ConstructorParameters<typeof jsPDF>[0]) {
      const doc = new jsPDF(options);
      doc.save = ((name: string) => { saved.push({ name, pdf: doc.output() }); }) as typeof doc.save;
      return doc;
    },
  };
});

import { jsPDF } from 'jspdf';
import { exportChatPDF, exportFactCheckPDF } from '../../services/pdfExportService';

const report: FactCheckReport = {
  generatedAt: '2026-12-23T12:00:00.000Z', reportType: 'THEORY', id: 'theory-1', title: 'Library check', language: 'en',
  summary: 'Summary written by the real library.', findings: ['First finding'], references: [], disclaimer: 'For education.',
};

beforeEach(() => { saved.length = 0; });

describe('PDF export with the real library', () => {
  it('writes complete documents for a fact check and a chat', async () => {
    await exportFactCheckPDF(report);
    await exportChatPDF([{ role: 'user', text: 'A question for the bot' }]);
    expect(saved).toHaveLength(2);
    for (const { name, pdf } of saved) {
      expect(name).toMatch(/\.pdf$/);
      expect(pdf.startsWith('%PDF-')).toBe(true);
      expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    }
    expect(saved[0].pdf).toContain('Summary written by the real library.');
    expect(saved[1].pdf).toContain('A question for the bot');
  });

  it('compresses page content that can be read again', () => {
    const doc = new jsPDF({ compress: true });
    const text = 'Compressed by fflate. '.repeat(20);
    doc.text(text, 10, 10);
    const pdf = Buffer.from(doc.output('arraybuffer'));
    expect(pdf.includes(text)).toBe(false);
    const start = pdf.indexOf('stream\n') + 'stream\n'.length;
    expect(inflateSync(pdf.subarray(start, pdf.indexOf('\nendstream', start))).toString('latin1')).toContain(text);
  });
});
