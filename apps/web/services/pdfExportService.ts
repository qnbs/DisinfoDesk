/**
 * PDF Export Service
 * 
 * PDF reports of analyses and chats, created on the device with jsPDF.
 * jsPDF is loaded when the first report is created.
 */

import { withoutBoldMarkup } from '../utils/chatConversation';
import type jsPDF from 'jspdf';
import type { MadeBy } from '../types';
import { FactCheckReport } from '../utils/factCheckReport';
import { madeByParts } from '../utils/madeBy';
import { isCheckableReference } from '@/utils/sourceAttribution';
import { translate } from '@/i18n/translate';

async function loadJsPDF() {
  const { default: jsPDF } = await import('jspdf');
  return jsPDF;
}

// ── Shared Constants ──
const COLORS = {
  bg: '#0f172a',
  headerBg: '#020617',
  accent: '#06b6d4',
  text: '#f8fafc',
  muted: '#94a3b8',
  danger: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
  border: '#334155',
} as const;

const FONT = { normal: 'helvetica', bold: 'helvetica' } as const;
const PAGE = { margin: 20, width: 210, height: 297 } as const;
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;

// ── Helpers ──
function addHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(COLORS.headerBg);
  doc.rect(0, 0, PAGE.width, 40, 'F');

  doc.setFillColor(COLORS.accent);
  doc.rect(0, 40, PAGE.width, 1, 'F');

  doc.setFont(FONT.bold, 'bold');
  doc.setFontSize(18);
  doc.setTextColor(COLORS.accent);
  doc.text('DISINFO DESK', PAGE.margin, 18);

  doc.setFontSize(8);
  doc.setTextColor(COLORS.muted);
  doc.text(title.toUpperCase(), PAGE.margin, 26);

  doc.setFontSize(7);
  doc.text(subtitle, PAGE.margin, 33);
}

function addFooter(doc: jsPDF, pageNum: number) {
  const y = PAGE.height - 10;
  doc.setFontSize(6);
  doc.setTextColor(COLORS.muted);
  doc.text(`DisinfoDesk · Fact-Check Report · Page ${pageNum}`, PAGE.margin, y);
  doc.text(new Date().toISOString(), PAGE.width - PAGE.margin, y, { align: 'right' });
}

function ensureSpace(doc: jsPDF, y: number, needed: number, pageNum: { value: number }): number {
  if (y + needed > PAGE.height - 20) {
    doc.addPage();
    pageNum.value++;
    addFooter(doc, pageNum.value);
    return 50;
  }
  return y;
}

function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth);
}

// ── 1. Fact-Check Report PDF ──
export async function exportFactCheckPDF(report: FactCheckReport): Promise<void> {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const pageNum = { value: 1 };

  // Header
  addHeader(doc, `FACT-CHECK REPORT · ${report.reportType}`, `ID: ${report.id} · Lang: ${report.language.toUpperCase()} · Generated: ${report.generatedAt}`);
  addFooter(doc, 1);

  let y = 50;

  // Title
  doc.setFont(FONT.bold, 'bold');
  doc.setFontSize(14);
  doc.setTextColor(COLORS.text);
  const titleLines = wrapText(doc, report.title, CONTENT_WIDTH);
  doc.text(titleLines, PAGE.margin, y);
  y += titleLines.length * 7 + 4;

  // Summary
  if (report.summary) {
    doc.setFillColor('#1e293b');
    doc.roundedRect(PAGE.margin, y, CONTENT_WIDTH, 4, 1, 1, 'F');
    y += 8;

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(COLORS.accent);
    doc.text('EXECUTIVE SUMMARY', PAGE.margin, y);
    y += 6;

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(COLORS.text);
    const summaryLines = wrapText(doc, report.summary, CONTENT_WIDTH);
    for (const line of summaryLines) {
      y = ensureSpace(doc, y, 5, pageNum);
      doc.text(line, PAGE.margin, y);
      y += 4;
    }
    y += 4;
  }

  // Findings
  if (report.findings.length > 0) {
    y = ensureSpace(doc, y, 15, pageNum);
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(COLORS.accent);
    doc.text('FINDINGS', PAGE.margin, y);
    y += 6;

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(COLORS.text);

    for (let i = 0; i < report.findings.length; i++) {
      const lines = wrapText(doc, `${i + 1}. ${report.findings[i]}`, CONTENT_WIDTH - 5);
      for (const line of lines) {
        y = ensureSpace(doc, y, 5, pageNum);
        doc.text(line, PAGE.margin + 3, y);
        y += 4;
      }
      y += 2;
    }
  }

  // References: unverified model suggestions are never listed under the references heading.
  const referenceGroups = [
    { heading: 'REFERENCES', color: COLORS.accent, items: report.references.filter(isCheckableReference), linked: true },
    {
      heading: translate('detail.provenance.suggestedHeading', {}, report.language).toUpperCase(),
      color: COLORS.warning,
      items: report.references.filter((ref) => !isCheckableReference(ref) && ref.provenance !== 'NOTICE'),
      linked: false,
    },
    {
      heading: translate('detail.provenance.NOTICE', {}, report.language).toUpperCase(),
      color: COLORS.muted,
      items: report.references.filter((ref) => ref.provenance === 'NOTICE'),
      linked: false,
    },
  ];
  for (const { heading, color, items, linked } of referenceGroups) {
    if (items.length === 0) continue;
    y = ensureSpace(doc, y, 15, pageNum);
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(color);
    doc.text(heading, PAGE.margin, y);
    y += 6;

    doc.setFontSize(7);
    doc.setFont(FONT.normal, 'normal');

    for (const ref of items) {
      y = ensureSpace(doc, y, 8, pageNum);
      doc.setTextColor(COLORS.text);
      doc.text(`• ${ref.title}`, PAGE.margin + 3, y);
      if (linked && ref.url) {
        y += 3.5;
        doc.setTextColor(COLORS.accent);
        doc.textWithLink(ref.url, PAGE.margin + 6, y, { url: ref.url });
      }
      y += 5;
    }
  }

  // Disclaimer
  if (report.disclaimer) {
    y = ensureSpace(doc, y, 20, pageNum);
    y += 5;
    doc.setFillColor('#1c1917');
    doc.roundedRect(PAGE.margin, y - 4, CONTENT_WIDTH, 16, 1, 1, 'F');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(7);
    doc.setTextColor(COLORS.warning);
    doc.text('DISCLAIMER', PAGE.margin + 4, y);
    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(6);
    doc.setTextColor(COLORS.muted);
    const disclaimerLines = wrapText(doc, report.disclaimer, CONTENT_WIDTH - 8);
    doc.text(disclaimerLines.slice(0, 3), PAGE.margin + 4, y + 4);
  }

  const safeName = report.title.replace(/[^a-z0-9]/gi, '_').substring(0, 40);
  doc.save(`DisinfoDesk_FactCheck_${safeName}.pdf`);
}

// ── 2. Chat Session PDF ──
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp?: number;
  origin?: 'rules' | 'system';
  madeBy?: MadeBy;
}

/** Height of a line of the label above a message, in mm. */
const LABEL_LINE = 2.5;

const speaker = ({ role, origin, madeBy }: ChatMessage): string => {
  if (role === 'user') return 'USER';
  if (origin === 'rules') return 'DR. VERITAS · FIXED RULES, NO AI';
  // A message of the app itself was not written by a model.
  const parts = origin ? [] : madeByParts(madeBy, 'en');
  return ['DR. VERITAS', ...parts].join(' · ');
};

export async function exportChatPDF(
  messages: ChatMessage[],
  sessionTitle?: string
): Promise<void> {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const pageNum = { value: 1 };
  const title = sessionTitle || 'Chat Session';

  addHeader(doc, 'DEBUNK CHAT · SESSION TRANSCRIPT', `${title} · ${messages.length} messages · ${new Date().toISOString()}`);
  addFooter(doc, 1);

  let y = 50;

  doc.setFont(FONT.bold, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(COLORS.text);
  doc.text(title, PAGE.margin, y);
  y += 10;

  for (const msg of messages) {
    y = ensureSpace(doc, y, 20, pageNum);

    const isUser = msg.role === 'user';
    const bgColor = isUser ? '#1e3a5f' : '#1a1a2e';
    const labelColor = isUser ? '#38bdf8' : COLORS.accent;
    const label = speaker(msg);

    doc.setFillColor(bgColor);
    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(7.5);
    const textLines = wrapText(doc, withoutBoldMarkup(msg), CONTENT_WIDTH - 10);
    // Measured in the font it is printed in; the time stands to the right of the first line.
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(6);
    const labelLines = wrapText(doc, label, CONTENT_WIDTH - 34);
    const labelH = (labelLines.length - 1) * LABEL_LINE;
    const blockH = Math.max(textLines.length * 4 + 10, 14) + labelH;

    y = ensureSpace(doc, y, blockH + 4, pageNum);
    doc.roundedRect(PAGE.margin, y - 2, CONTENT_WIDTH, blockH, 2, 2, 'F');

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(6);
    doc.setTextColor(labelColor);
    doc.text(labelLines, PAGE.margin + 4, y + 3);

    if (msg.timestamp) {
      doc.setTextColor(COLORS.muted);
      doc.text(new Date(msg.timestamp).toLocaleTimeString(), PAGE.width - PAGE.margin - 4, y + 3, { align: 'right' });
    }

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(COLORS.text);
    doc.text(textLines, PAGE.margin + 4, y + 8 + labelH);

    y += blockH + 4;
  }

  doc.save(`DisinfoDesk_Chat_${Date.now()}.pdf`);
}
