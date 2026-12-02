/**
 * Which package goes into which vendor chunk, those that the start of the app needs first. The order is
 * a priority: a chunk also takes the dependencies of its packages, unless an earlier chunk has them.
 * Otherwise the charts would take React, and the browser would load the charts on the first visit.
 */
const CHUNKS: Record<string, (string | RegExp)[]> = {
  'vendor-react': [
    'react', 'react-dom', 'scheduler', 'react-router', 'react-router-dom', 'react-redux', 'react-error-boundary',
    '@reduxjs/toolkit', 'redux', 'redux-thunk', 'redux-persist', 'redux-undo', 'immer', 'reselect',
    'use-sync-external-store', /^@standard-schema\//, 'lucide-react', 'clsx', 'tailwind-merge',
  ],
  'vendor-i18n': ['i18next', 'react-i18next'],
  'vendor-validation': ['zod', 'dompurify'],
  'vendor-ai': ['@google/genai', 'p-retry', 'retry'],
  'vendor-charts': [
    'recharts', /^d3-/, 'victory-vendor', 'internmap', 'decimal.js-light', 'eventemitter3', 'tiny-invariant', 'es-toolkit',
  ],
  'vendor-pdf': [
    'jspdf', 'html2canvas', 'canvg', 'core-js', 'pako', 'fast-png', 'iobuffer', 'fflate', 'svg-pathdata', 'rgbcolor',
    'stackblur-canvas', 'css-line-break', 'raf', 'performance-now', '@babel/runtime',
  ],
};

/** Helpers of the compiler that modules of any chunk can need. */
/** Ids have backslashes on Windows, where the desktop app builds its own bundle. */
const normalized = (id: string): string => id.replaceAll('\\', '/');

export const isSharedHelper = (id: string): boolean => /vite\/preload-helper|node_modules\/@oxc-project\//.test(normalized(id));

/**
 * The package of a module. Only the last node_modules part counts: the folders of pnpm also carry the
 * names of peers, so that the path of recharts contains "react".
 */
export function packageOf(id: string): string | null {
  return /.*node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(normalized(id))?.[1] ?? null;
}

const matches = (name: string, entry: string | RegExp) => (typeof entry === 'string' ? entry === name : entry.test(name));

function belongsTo(id: string, entries: (string | RegExp)[]): boolean {
  const name = packageOf(id);
  return name !== null && entries.some((entry) => matches(name, entry));
}

export const vendorChunkOf = (id: string): string | null =>
  Object.entries(CHUNKS).find(([, entries]) => belongsTo(id, entries))?.[0] ?? null;

/** For `codeSplitting.groups`. */
export const vendorGroups = [
  { name: 'vendor-base', test: isSharedHelper },
  ...Object.entries(CHUNKS).map(([name, entries]) => ({ name, test: (id: string) => belongsTo(id, entries) })),
].map((group, index, all) => ({ ...group, priority: all.length - index }));
