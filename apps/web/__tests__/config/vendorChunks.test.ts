import { describe, expect, it } from 'vitest';
import { isSharedHelper, packageOf, vendorChunkOf, vendorGroups } from '../../config/vendorChunks';
import unusedOptionalDepStub from '../../config/unusedOptionalDepStub';

const pnpm = (folder: string, name: string) => `/repo/node_modules/.pnpm/${folder}/node_modules/${name}/dist/index.js`;

describe('vendor chunks', () => {
  it.each([
    // The folder of recharts names its peer react; it must not end up next to React.
    [pnpm('recharts@3.8.1_react-dom@19.2.0_react@19.2.0', 'recharts'), 'recharts', 'vendor-charts'],
    [pnpm('react-i18next@17.0.0_i18next@26.0.0_react@19.2.0', 'react-i18next'), 'react-i18next', 'vendor-i18n'],
    [pnpm('@reduxjs+toolkit@2.12.0_react@19.2.0', '@reduxjs/toolkit'), '@reduxjs/toolkit', 'vendor-react'],
    [pnpm('react@19.2.0', 'react'), 'react', 'vendor-react'],
    [pnpm('zod@4.0.0', 'zod'), 'zod', 'vendor-validation'],
    [pnpm('@google+genai@2.7.0', '@google/genai'), '@google/genai', 'vendor-ai'],
    [pnpm('d3-scale@4.0.2', 'd3-scale'), 'd3-scale', 'vendor-charts'],
    [pnpm('left-pad@1.0.0', 'left-pad'), 'left-pad', null],
    ['C:\\repo\\node_modules\\jspdf\\dist\\jspdf.js', 'jspdf', 'vendor-pdf'],
    ['/repo/apps/web/components/reactThings.tsx', null, null],
  ])('%s', (id, name, chunk) => {
    expect(packageOf(id)).toBe(name);
    expect(vendorChunkOf(id)).toBe(chunk);
  });

  it('lets the chunks of the start take their modules first', () => {
    const order = [...vendorGroups].sort((a, b) => b.priority - a.priority).map(({ name }) => name);
    expect(new Set(vendorGroups.map(({ priority }) => priority)).size).toBe(vendorGroups.length);
    expect(order.slice(0, 4)).toEqual(['vendor-base', 'vendor-react', 'vendor-i18n', 'vendor-validation']);
    for (const late of ['vendor-ai', 'vendor-charts', 'vendor-pdf']) {
      expect(order.indexOf(late), late).toBeGreaterThan(3);
    }
  });

  it('recognizes the helpers that every chunk can need', () => {
    expect(isSharedHelper('\0vite/preload-helper.js')).toBe(true);
    expect(isSharedHelper(pnpm('@oxc-project+runtime@0.160.0', '@oxc-project/runtime'))).toBe(true);
    expect(isSharedHelper(pnpm('react@19.2.0', 'react'))).toBe(false);
  });

  // Every platform builds its own bundle. On Windows the ids have backslashes, and a helper that was not
  // recognized there landed in another chunk: the archive failed with "l is not a function" (2.1.0-rc.2).
  it.each([
    ['/repo/node_modules/.pnpm/@oxc-project+runtime@0.1.0/node_modules/@oxc-project/runtime/src/helpers/defineProperty.js', true],
    ['C:\\repo\\node_modules\\.pnpm\\@oxc-project+runtime@0.1.0\\node_modules\\@oxc-project\\runtime\\src\\helpers\\defineProperty.js', true],
    ['\x00vite/preload-helper.js', true],
    ['C:\\repo\\node_modules\\vite\\preload-helper.js', true],
    ['C:\\repo\\apps\\web\\components\\Dashboard.tsx', false],
  ])('recognizes helpers on every platform: %s', (id, expected) => {
    expect(isSharedHelper(id)).toBe(expected);
  });

  it('assigns the same chunks with the paths of Windows', () => {
    const windows = (id: string) => `C:${id.replaceAll('/', '\\')}`;
    for (const id of ['/r/node_modules/.pnpm/react@19/node_modules/react/index.js', '/r/node_modules/.pnpm/recharts@3/node_modules/recharts/lib/index.js', '/r/node_modules/zod/index.js']) {
      expect(vendorChunkOf(windows(id))).toBe(vendorChunkOf(id));
    }
  });

  it('rejects calls to the unused optional jsPDF rasterizer stub', () => {
    expect(() => unusedOptionalDepStub()).toThrow(/not bundled/i);
  });
});
