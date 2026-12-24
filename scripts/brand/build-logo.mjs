/**
 * Creates every icon and the preview picture for shared links from apps/web/config/logo.json.
 * Run `pnpm run logo` after a change of the drawing. `__tests__/config/logo.test.ts` fails if this was forgotten.
 */
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { SMALL_UP_TO, logoSvg, sha256, svgFiles } from './logo.mjs';

const SOURCE = 'apps/web/config/logo.json';
const LOCK = 'apps/web/config/logo.lock.json';
const WEB = 'apps/web/public/icons';
const DESKTOP = 'src-tauri/icons';
const FONT = 'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2';

const source = readFileSync(SOURCE);
const logo = JSON.parse(source);
const files = {};
const keep = (path, data) => {
  writeFileSync(path, data);
  files[path] = sha256(data);
};

const browser = await chromium.launch();
const page = await browser.newPage();

async function render(html, width, height) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`);
  await page.evaluate(() => globalThis.document.fonts.ready);
  return page.screenshot({ omitBackground: true, type: 'png' });
}
const square = (svg, size) => render(svg.replace('<svg ', `<svg width="${size}" height="${size}" `), size, size);
const icon = (size, options) => square(logoSvg(logo, { small: size <= SMALL_UP_TO, ...options }), size);

/** Windows: a directory of entries, then the PNG files. */
function ico(images) {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, index) => {
    const at = 6 + index * 16;
    head.writeUInt8(size % 256, at);
    head.writeUInt8(size % 256, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(({ png }) => png)]);
}

/** macOS: blocks of a type, a length and a PNG file. */
function icns(images) {
  const block = (type, data) => {
    const head = Buffer.alloc(8);
    head.write(type, 'latin1');
    head.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([head, data]);
  };
  return block('icns', Buffer.concat(images.map(({ type, png }) => block(type, png))));
}

for (const [path, svg] of Object.entries(svgFiles(logo))) keep(path, svg);

keep(`${WEB}/favicon-32.png`, await icon(32));
keep(`${WEB}/icon-192.png`, await icon(192));
keep(`${WEB}/icon-512.png`, await icon(512));
// iOS rounds the corners itself and shows transparent ones in black.
keep(`${WEB}/apple-touch-icon.png`, await icon(180, { radius: 0, scale: 0.86 }));
keep(`${WEB}/icon-maskable-512.png`, await icon(512, { radius: 0, scale: 0.68 }));

const sizes = new Map();
for (const size of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) sizes.set(size, await icon(size));
keep(`${DESKTOP}/32x32.png`, sizes.get(32));
keep(`${DESKTOP}/128x128.png`, sizes.get(128));
keep(`${DESKTOP}/128x128@2x.png`, sizes.get(256));
keep(`${DESKTOP}/icon.png`, sizes.get(1024));
keep(`${DESKTOP}/icon.ico`, ico([16, 24, 32, 48, 64, 256].map((size) => ({ size, png: sizes.get(size) }))));
keep(`${DESKTOP}/icon.icns`, icns([['icp4', 16], ['icp5', 32], ['ic07', 128], ['ic08', 256], ['ic09', 512], ['ic10', 1024]]
  .map(([type, size]) => ({ type, png: sizes.get(size) }))));

const font = readFileSync(FONT).toString('base64');
keep('apps/web/public/icons/preview-1200x630.png', await render(`<style>
@font-face{font-family:G;src:url(data:font/woff2;base64,${font});font-weight:300 700}
body{width:1200px;height:630px;display:flex;align-items:center;gap:64px;padding:0 88px;box-sizing:border-box;background:${logo.colors.ground};color:${logo.colors.main};font-family:G}
h1{font-size:104px;letter-spacing:-3px;font-weight:700}p{font-size:36px;line-height:1.35;margin-top:20px;font-weight:400}i{display:block;width:120px;height:8px;border-radius:4px;background:${logo.colors.accent};margin-top:36px}
</style>${logoSvg(logo, { radius: 0 }).replace('<svg ', '<svg width="340" height="340" style="flex:none" ')}
<div><h1>DisinfoDesk</h1><p>An interactive compendium of modern myths and conspiracy theories.</p><i></i></div>`, 1200, 630));

await browser.close();
writeFileSync(LOCK, `${JSON.stringify({ source: sha256(source), files }, null, 2)}\n`);
console.log(`${Object.keys(files).length} files written`);
