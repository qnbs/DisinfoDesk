/** Turns the one drawing of the logo (apps/web/config/logo.json) into SVG. No file access here. */
import { createHash } from 'node:crypto';

/** Below this size the eye would fill up, so only the triangle and the lens are left. */
export const SMALL_UP_TO = 32;

const strokes = ({ colors }, shapes, onlyColor) => shapes
  .map(({ color, width, d }) => `<path d="${d}" stroke="${onlyColor ?? colors[color]}" stroke-width="${width}"/>`)
  .join('');

const mark = (logo, shapes, onlyColor) =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${strokes(logo, shapes, onlyColor)}</g>`;

/** The logo on its ground. A radius of 0 fills the square, `scale` keeps the mark away from the edge. */
export function logoSvg(logo, { small = false, radius = 21, scale = 1 } = {}) {
  const { size, colors } = logo;
  const drawing = mark(logo, small ? logo.small : logo.full);
  const offset = +((size * (1 - scale)) / 2).toFixed(2);
  const placed = scale === 1 ? drawing : `<g transform="translate(${offset} ${offset}) scale(${scale})">${drawing}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${colors.ground}"/>${placed}</svg>\n`;
}

/** One color without a ground, for pinned tabs. */
export const maskSvg = (logo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${logo.size} ${logo.size}">${mark(logo, logo.small, '#000')}</svg>\n`;

/** The SVG files. The PNG files are rendered from the same drawings by build-logo.mjs. */
export const svgFiles = (logo) => ({
  'apps/web/public/icons/icon.svg': logoSvg(logo),
  'apps/web/public/icons/favicon.svg': logoSvg(logo, { small: true }),
  'apps/web/public/icons/icon-maskable.svg': logoSvg(logo, { radius: 0, scale: 0.68 }),
  'apps/web/public/icons/mask-icon.svg': maskSvg(logo),
});

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
