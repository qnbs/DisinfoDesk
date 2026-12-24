// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sha256, svgFiles } from '../../../../scripts/brand/logo.mjs';
import lock from '../../config/logo.lock.json';
import logo from '../../config/logo.json';
import { manifest } from '../../config/pwa';

const root = resolve(__dirname, '../../../..');
const read = (path: string) => readFileSync(resolve(root, path));
const html = read('apps/web/index.html').toString();
const pngSize = (path: string) => [read(path).readUInt32BE(16), read(path).readUInt32BE(20)];

describe('one source for the logo', () => {
  it('has all icons made from the present drawing; otherwise run `pnpm run logo`', () => {
    expect(sha256(read('apps/web/config/logo.json'))).toBe(lock.source);
    for (const [path, hash] of Object.entries(lock.files)) expect(sha256(read(path)), path).toBe(hash);
    for (const [path, svg] of Object.entries(svgFiles(logo))) expect(read(path).toString(), path).toBe(svg);
  });

  it('uses no text and no font, which would depend on the computer that renders it', () => {
    for (const svg of Object.values(svgFiles(logo))) expect(svg).not.toMatch(/<text|font/);
  });

  it('links only icons that exist and were made by the script', () => {
    const linked = [...html.matchAll(/icons\/[\w.-]+/g)].map(([path]) => path);
    const used = [...linked, ...manifest.icons.map(({ src }) => src)];
    expect(linked.length).toBeGreaterThanOrEqual(6);
    for (const path of used) expect(Object.keys(lock.files)).toContain(`apps/web/public/${path}`);
  });

  it('has a preview picture for shared links in the size that the page announces', () => {
    expect(html).toContain('<meta property="og:image" content="https://qnbs.github.io/DisinfoDesk/icons/preview-1200x630.png" />');
    expect(pngSize('apps/web/public/icons/preview-1200x630.png')).toEqual([1200, 630]);
    expect(pngSize('apps/web/public/icons/apple-touch-icon.png')).toEqual([180, 180]);
  });
});
