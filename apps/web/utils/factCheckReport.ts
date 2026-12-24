import type { AnalysisOrigin } from '../types';
import { APP_BUILD_STAMP } from '../config/appInfo';
import type { ReportReference } from './sourceAttribution';

export interface FactCheckReport {
  generatedAt: string;
  appBuild?: string;
  reportType: 'THEORY' | 'MEDIA';
  id: string;
  title: string;
  language: 'de' | 'en';
  summary?: string;
  findings: string[];
  references: ReportReference[];
  disclaimer?: string;
  metadata?: Record<string, unknown>;
}

export function buildTheoryReportMetadata(
  origin?: AnalysisOrigin,
  notes?: string,
  execution?: import('../types').AnalysisExecution,
): Record<string, unknown> | undefined {
  const metadata: Record<string, unknown> = {};
  if (origin?.provider) metadata.provider = origin.provider;
  if (origin?.model) metadata.model = origin.model;
  if (origin?.host) metadata.host = origin.host;
  if (origin?.costUsd !== undefined) metadata.reportedCost = `${origin.costUsd} USD`;
  if (execution) {
    metadata.analysisId = execution.analysisId;
    metadata.executionMode = execution.requestedMode;
    metadata.actualEngine = execution.actualEngine;
    metadata.modelOrRuleVersion = execution.modelOrRuleVersion;
    metadata.retrievalMode = execution.retrievalMode;
    metadata.sourceIds = execution.sourceIds;
  }
  const trimmedNotes = notes?.trim();
  if (trimmedNotes) metadata.notes = trimmedNotes;
  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

const safeFilePart = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '') || 'record';

export const isSafeHttpUrl = (url?: string): url is string =>
  typeof url === 'string' && /^https?:\/\//i.test(url.trim());

const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const downloadSafeJson = (filenameBase: string, payload: unknown) => {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${safeFilePart(filenameBase)}.json`);
};

export const downloadMarkdown = ({ markdown, name }: { markdown: string; name: string }) => {
  triggerDownload(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), `${safeFilePart(name)}.md`);
};

export const downloadFactCheckReport = (report: FactCheckReport) => {
  const payload = {
    ...report,
    appBuild: report.appBuild || APP_BUILD_STAMP,
    generatedAt: report.generatedAt || new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `fact-check-report-${safeFilePart(report.reportType)}-${safeFilePart(report.id)}.json`);
};

const escapeMarkdownText = (value: string): string =>
  value.replace(/[\r\n]+/g, ' ').replace(/[\\[\]]/g, '\\$&').trim();

const PROVENANCE_FIELDS = {
  provider: 'Provider',
  model: 'Model',
  host: 'Host of the Model',
  reportedCost: 'Reported Cost',
  actualEngine: 'Execution Engine',
  executionMode: 'Execution Mode',
  modelOrRuleVersion: 'Model or Rule Version',
  retrievalMode: 'Retrieval Mode',
  analysisId: 'Analysis ID',
};

function formatProvenanceFields(metadata?: Record<string, unknown>): string[] {
  return Object.entries(PROVENANCE_FIELDS).flatMap(([key, label]) => {
    const value = metadata?.[key];
    if (typeof value !== 'string') return [];
    const formatted = escapeMarkdownText(value);
    return formatted ? [`- **${label}:** ${formatted}`] : [];
  });
}

const MARKDOWN_URL_ESCAPES: Record<string, string> = {
  '(': '%28',
  ')': '%29',
  '<': '%3C',
  '>': '%3E',
};

const formatSafeMarkdownUrl = (url: string): string =>
  url.trim().replace(/[\r\n\s]+/g, '').replace(/[()<>]/g, (ch) => MARKDOWN_URL_ESCAPES[ch] ?? ch);

const formatReferenceLine = (ref: ReportReference, idx: number): string => {
  const safeTitle = escapeMarkdownText(ref.title);
  const provenance = ref.provenance ? ` [${ref.provenance}]` : '';
  if (isSafeHttpUrl(ref.url)) {
    return `${idx + 1}. [${safeTitle}](${formatSafeMarkdownUrl(ref.url)})${provenance}`;
  }
  return `${idx + 1}. ${safeTitle}${provenance}`;
};

export const formatFactCheckMarkdown = (report: FactCheckReport): string => {
  const lines: string[] = [
    `# ${report.title}`,
    '',
    `- **Type:** ${report.reportType}`,
    `- **ID:** ${report.id}`,
    `- **Language:** ${report.language.toUpperCase()}`,
    `- **Build:** ${report.appBuild || APP_BUILD_STAMP}`,
    `- **Generated:** ${report.generatedAt || new Date().toISOString()}`,
  ];

  const meta = report.metadata;
  lines.push(...formatProvenanceFields(meta));

  if (report.summary?.trim()) {
    lines.push('', '## Summary', '', report.summary.trim());
  }

  if (report.findings.length > 0) {
    lines.push('', '## Findings', '');
    for (const finding of report.findings) {
      lines.push(`- ${finding}`);
    }
  }

  if (meta && typeof meta.notes === 'string' && meta.notes.trim()) {
    lines.push('', '## Researcher Notes', '', meta.notes.trim());
  }

  if (report.references.length > 0) {
    lines.push('', '## References', '');
    report.references.forEach((ref, idx) => {
      lines.push(formatReferenceLine(ref, idx));
    });
  }

  if (report.disclaimer?.trim()) {
    lines.push('', '---', '', `> ${report.disclaimer.trim()}`);
  }

  return `${lines.join('\n')}\n`;
};

export const downloadFactCheckMarkdown = (report: FactCheckReport) => {
  downloadMarkdown({ markdown: formatFactCheckMarkdown(report), name: `fact-check-report-${report.reportType}-${report.id}` });
};
