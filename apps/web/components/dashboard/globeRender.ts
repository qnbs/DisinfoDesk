import { TIER_COLOR, TIER_COLOR_LIGHT, type Tier } from './catalog';
import { WORLD_ROWS } from './worldDots';

/**
 * Drawing of the catalog globe on a 2D canvas (#302): the Earth as glowing points of land, the entries at the places
 * that their own texts name, arcs between related entries, and an orbit for the entries without one place. The loop
 * is in `canvasLoop.ts`, the component in `EarthGlobe.tsx`.
 */

export interface Frame { ctx: CanvasRenderingContext2D; width: number; height: number; appearance: 'dark' | 'light' }
interface Vec { x: number; y: number; z: number }
interface Spot { x: number; y: number }
interface Projected extends Spot { depth: number }
interface GlobePalette {
  atmosphere: readonly [string, string, string];
  sea: readonly [string, string, string];
  seaStroke: string;
  land: string;
  graticule: string;
  graticuleAlpha: number;
  arc: string;
  arcPulse: string;
  arcGlow: string;
  orbit: string;
  hud: string;
  hudSweep: string;
  tiers: Record<Tier, string>;
}
interface View { cx: number; cy: number; radius: number; spin: number; time: number; palette: GlobePalette }

/** An entry as the globe shows it: at its place, or in orbit. */
export interface GlobeEntry { id: string; tier: Tier; place?: { lat: number; lon: number } }
/** Where a located entry was drawn in the last frame, for pointing at it. */
export interface Hit extends Spot { id: string }

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
/** The north pole leans towards the viewer. */
const TILT = 0.38;
/** The Atlantic faces the viewer first: Americas, Europe and Africa. */
const START = 35 * RAD;
/** Radians per millisecond: one turn in about 80 seconds. */
const SPIN = 0.0000785;
const ORBIT_SPEED = 0.00005;
const PALETTES: Record<'dark' | 'light', GlobePalette> = {
  dark: {
    atmosphere: ['rgba(34, 211, 238, 0.30)', 'rgba(34, 211, 238, 0.10)', 'rgba(34, 211, 238, 0)'],
    sea: ['rgba(22, 78, 99, 0.78)', 'rgba(8, 31, 48, 0.82)', 'rgba(2, 6, 23, 0.9)'],
    seaStroke: 'rgba(103, 232, 249, 0.45)',
    land: '#67e8f9',
    graticule: '#94a3b8',
    graticuleAlpha: 0.22,
    arc: 'rgba(196, 181, 253, 0.42)',
    arcPulse: '#ede9fe',
    arcGlow: '#a78bfa',
    orbit: 'rgba(148, 163, 184, 0.22)',
    hud: 'rgba(6, 182, 212, 0.25)',
    hudSweep: 'rgba(34, 211, 238, 0.6)',
    tiers: TIER_COLOR,
  },
  light: {
    atmosphere: ['rgba(14, 116, 144, 0.20)', 'rgba(14, 116, 144, 0.08)', 'rgba(14, 116, 144, 0)'],
    sea: ['rgba(224, 242, 254, 0.64)', 'rgba(203, 213, 225, 0.52)', 'rgba(148, 163, 184, 0.38)'],
    seaStroke: 'rgba(14, 116, 144, 0.55)',
    land: '#0e7490',
    graticule: '#64748b',
    graticuleAlpha: 0.36,
    arc: 'rgba(109, 40, 217, 0.52)',
    arcPulse: '#6d28d9',
    arcGlow: '#6d28d9',
    orbit: 'rgba(100, 116, 139, 0.48)',
    hud: 'rgba(14, 116, 144, 0.34)',
    hudSweep: 'rgba(14, 116, 144, 0.78)',
    tiers: TIER_COLOR_LIGHT,
  },
};

const toVec = (lat: number, lon: number): Vec => ({
  x: Math.cos(lat * RAD) * Math.sin(lon * RAD),
  y: Math.sin(lat * RAD),
  z: Math.cos(lat * RAD) * Math.cos(lon * RAD),
});

function decodeLand(rows: readonly (readonly number[])[]): Vec[] {
  const points: Vec[] = [];
  for (const [lat, samples, ...runs] of rows) {
    let index = 0;
    runs.forEach((run, k) => {
      if (k % 2 === 1) for (let j = 0; j < run; j += 1) points.push(toVec(lat, -180 + ((index + j + 0.5) * 360) / samples));
      index += run;
    });
  }
  return points;
}

const LAND = decodeLand(WORLD_ROWS);

/** Parallels and meridians every 30 degrees, as dotted lines. */
const GRATICULE: Vec[] = [
  ...[-60, -30, 0, 30, 60].flatMap((lat) => Array.from({ length: 120 }, (_, i) => toVec(lat, -180 + i * 3))),
  ...Array.from({ length: 12 }, (_, m) => -180 + m * 30).flatMap((lon) => Array.from({ length: 57 }, (_, i) => toVec(-84 + i * 3, lon))),
];

function project(v: Vec, view: View, lift = 1): Projected {
  const x = v.x * Math.cos(view.spin) + v.z * Math.sin(view.spin);
  const z = -v.x * Math.sin(view.spin) + v.z * Math.cos(view.spin);
  const y = v.y * Math.cos(TILT) - z * Math.sin(TILT);
  const depth = v.y * Math.sin(TILT) + z * Math.cos(TILT);
  return { x: view.cx + x * view.radius * lift, y: view.cy - y * view.radius * lift, depth };
}

function circle(ctx: CanvasRenderingContext2D, center: Spot, radius: number) {
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, TAU);
}

/** Points of a great circle from a to b, lifted above the surface in the middle. */
function arcBetween(a: Vec, b: Vec, steps = 32): { v: Vec; lift: number }[] {
  const angle = Math.acos(Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z)));
  if (angle < 1e-3) return [];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const [ka, kb] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
    return { v: { x: a.x * ka + b.x * kb, y: a.y * ka + b.y * kb, z: a.z * ka + b.z * kb }, lift: 1 + 0.16 * Math.sin(Math.PI * t) * Math.min(1, angle) };
  });
}

/** What the globe shows, prepared once per set of entries. */
export interface Scene {
  located: { entry: GlobeEntry; v: Vec }[];
  orbiting: GlobeEntry[];
  /** The related pairs of located entries, each once, and the arc between them. */
  links: [string, string][];
  arcs: { v: Vec; lift: number }[][];
}

/** Pairs of located entries that the catalog relates, in either direction (its relations are not always mutual). */
function relatedPairs(located: Scene['located'], related: (id: string) => readonly string[]): [string, string][] {
  const ids = new Set(located.map(({ entry }) => entry.id));
  const pairs = new Map<string, [string, string]>();
  for (const id of ids) {
    for (const other of related(id)) {
      if (other === id || !ids.has(other)) continue;
      const pair: [string, string] = id < other ? [id, other] : [other, id];
      pairs.set(pair.join('|'), pair);
    }
  }
  return [...pairs.values()];
}

/** Arcs join located entries that the catalog lists as related, each pair once. */
export function prepareScene(entries: readonly GlobeEntry[], related: (id: string) => readonly string[]): Scene {
  const located = entries.filter((entry) => entry.place).map((entry) => ({ entry, v: toVec(entry.place?.lat ?? 0, entry.place?.lon ?? 0) }));
  const byId = new Map(located.map((item) => [item.entry.id, item.v]));
  const links = relatedPairs(located, related);
  const arcs = links.map(([a, b]) => arcBetween(byId.get(a) as Vec, byId.get(b) as Vec)).filter((arc) => arc.length > 0);
  return { located, orbiting: entries.filter((entry) => !entry.place), links, arcs };
}

function drawAtmosphere(ctx: CanvasRenderingContext2D, view: View) {
  const center = { x: view.cx, y: view.cy };
  const halo = ctx.createRadialGradient(center.x, center.y, view.radius * 0.92, center.x, center.y, view.radius * 1.28);
  halo.addColorStop(0, view.palette.atmosphere[0]);
  halo.addColorStop(0.35, view.palette.atmosphere[1]);
  halo.addColorStop(1, view.palette.atmosphere[2]);
  ctx.fillStyle = halo;
  circle(ctx, center, view.radius * 1.28);
  ctx.fill();
}

/** The sea: translucent, so that the far side of the land shimmers through. */
function drawSea(ctx: CanvasRenderingContext2D, view: View) {
  const light = { x: view.cx - view.radius * 0.35, y: view.cy - view.radius * 0.4 };
  const sea = ctx.createRadialGradient(light.x, light.y, view.radius * 0.05, view.cx, view.cy, view.radius);
  sea.addColorStop(0, view.palette.sea[0]);
  sea.addColorStop(0.6, view.palette.sea[1]);
  sea.addColorStop(1, view.palette.sea[2]);
  ctx.fillStyle = sea;
  circle(ctx, { x: view.cx, y: view.cy }, view.radius);
  ctx.fill();
  ctx.strokeStyle = view.palette.seaStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

/** Points of one layer, either the near or the far side. */
function drawPoints(ctx: CanvasRenderingContext2D, points: readonly Vec[], view: View, style: { color: string; near: boolean; size: number; alpha: number }) {
  ctx.fillStyle = style.color;
  for (const point of points) {
    const p = project(point, view);
    if (p.depth > 0 === style.near) {
      ctx.globalAlpha = style.near ? style.alpha * (0.35 + 0.65 * p.depth) : style.alpha;
      ctx.fillRect(p.x - style.size / 2, p.y - style.size / 2, style.size, style.size);
    }
  }
  ctx.globalAlpha = 1;
}

/** Arcs on the near side, each with a light that travels along it while the globe turns. */
function drawArcs(ctx: CanvasRenderingContext2D, arcs: Scene['arcs'], view: View) {
  ctx.lineWidth = 1.2;
  arcs.forEach((arc, index) => {
    const points = arc.map(({ v, lift }) => project(v, view, lift));
    ctx.strokeStyle = view.palette.arc;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 || points[i - 1].depth < -0.05 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    const head = points[Math.floor((((view.time / 2800) + index * 0.37) % 1) * points.length)];
    if (view.time > 0 && head && head.depth > 0) {
      ctx.fillStyle = view.palette.arcPulse;
      ctx.shadowColor = view.palette.arcGlow;
      ctx.shadowBlur = 8;
      circle(ctx, head, 1.8);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  });
}

/** The located entries: glowing points that pulse, the most severe more strongly. */
function drawPlaces(ctx: CanvasRenderingContext2D, located: Scene['located'], view: View): Hit[] {
  const hits: Hit[] = [];
  located.forEach(({ entry, v }, index) => {
    const p = project(v, view);
    if (p.depth <= 0) return;
    const color = view.palette.tiers[entry.tier];
    ctx.globalAlpha = 0.4 + 0.6 * p.depth;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    circle(ctx, p, 2.2 + 1.6 * p.depth);
    ctx.fill();
    ctx.shadowBlur = 0;
    const phase = view.time > 0 ? ((view.time / 2200) + index * 0.13) % 1 : 0.35;
    ctx.globalAlpha = (1 - phase) * (entry.tier === 'extreme' ? 0.9 : 0.55) * p.depth;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    circle(ctx, p, 4 + phase * (entry.tier === 'extreme' ? 14 : 9));
    ctx.stroke();
    hits.push({ id: entry.id, x: p.x, y: p.y });
  });
  ctx.globalAlpha = 1;
  return hits;
}

/** Entries without one place circle the globe on a tilted orbit; `near` draws the half in front of it. */
function drawOrbit(ctx: CanvasRenderingContext2D, orbiting: readonly GlobeEntry[], view: View, near: boolean) {
  const rx = view.radius * 1.34;
  const ry = view.radius * 0.3;
  ctx.save();
  ctx.translate(view.cx, view.cy);
  ctx.rotate(-0.28);
  ctx.strokeStyle = view.palette.orbit;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
  ctx.stroke();
  orbiting.forEach((entry, i) => {
    const angle = (i / orbiting.length) * TAU + view.time * ORBIT_SPEED;
    if (Math.sin(angle) > 0 !== near) return;
    ctx.globalAlpha = near ? 0.95 : 0.35;
    ctx.fillStyle = view.palette.tiers[entry.tier];
    circle(ctx, { x: Math.cos(angle) * rx, y: Math.sin(angle) * ry }, near ? 2 : 1.4);
    ctx.fill();
  });
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** A dotted ring with a sweeping arc around everything. */
function drawHud(ctx: CanvasRenderingContext2D, view: View) {
  const center = { x: view.cx, y: view.cy };
  const ring = view.radius * 1.5;
  const sweep = view.time * 0.0006;
  ctx.save();
  ctx.strokeStyle = view.palette.hud;
  ctx.setLineDash([2, 10]);
  ctx.lineDashOffset = -view.time / 90;
  circle(ctx, center, ring);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = view.palette.hudSweep;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(center.x, center.y, ring, sweep, sweep + 0.6);
  ctx.stroke();
  ctx.restore();
}

const TIP_WIDTH = 224;
const TIP_EDGE_PAD = 12;
const TIP_TOP_FLIP_PX = 96;

export interface TipPosition {
  left: number;
  top: number;
  placement: 'above' | 'below';
}

/** Clamps a globe hover card within the canvas bounds and flips it below northern-rim markers. */
export function clampTipPosition(
  hit: Spot,
  bounds: { width: number; height: number },
): TipPosition {
  const effectiveWidth = Math.min(TIP_WIDTH, Math.max(0, bounds.width - TIP_EDGE_PAD * 2));
  const half = effectiveWidth / 2 + TIP_EDGE_PAD;
  const left = bounds.width <= half * 2
    ? bounds.width / 2
    : Math.min(bounds.width - half, Math.max(half, hit.x));
  const flipBelow = hit.y < TIP_TOP_FLIP_PX && bounds.height >= TIP_TOP_FLIP_PX * 2;
  return { left, top: hit.y, placement: flipBelow ? 'below' : 'above' };
}

function drawHighlightReticle(ctx: CanvasRenderingContext2D, hit: Hit, palette: GlobePalette) {
  ctx.save();
  ctx.strokeStyle = palette.hudSweep;
  ctx.lineWidth = 1.6;
  circle(ctx, hit, 10);
  ctx.stroke();
  ctx.strokeStyle = palette.seaStroke;
  ctx.lineWidth = 1;
  circle(ctx, hit, 6);
  ctx.stroke();
  ctx.restore();
}

/** Paints one frame and returns where the located entries are. `time` 0 is the still frame of reduced motion. */
export function drawGlobe(
  { ctx, width, height, appearance }: Frame,
  scene: Scene,
  time: number,
  highlightedId: string | null = null,
): Hit[] {
  const radius = Math.max(0, Math.min(width / 2 / 1.55, height / 2 / 1.55));
  const palette = PALETTES[appearance];
  const view: View = { cx: width / 2, cy: height / 2, radius, spin: START + time * SPIN, time, palette };
  ctx.clearRect(0, 0, width, height);
  drawHud(ctx, view);
  drawAtmosphere(ctx, view);
  drawOrbit(ctx, scene.orbiting, view, false);
  drawPoints(ctx, LAND, view, { color: palette.land, near: false, size: 1.3, alpha: 0.12 });
  drawSea(ctx, view);
  drawPoints(ctx, GRATICULE, view, { color: palette.graticule, near: true, size: 0.9, alpha: palette.graticuleAlpha });
  drawPoints(ctx, LAND, view, { color: palette.land, near: true, size: 1.9, alpha: 0.95 });
  drawArcs(ctx, scene.arcs, view);
  const hits = drawPlaces(ctx, scene.located, view);
  if (highlightedId) {
    const target = hits.find((hit) => hit.id === highlightedId);
    if (target) drawHighlightReticle(ctx, target, palette);
  }
  drawOrbit(ctx, scene.orbiting, view, true);
  return hits;
}

export function fit(element: HTMLCanvasElement, frame: Frame) {
  const { width, height } = (element.parentElement ?? element).getBoundingClientRect();
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  element.width = Math.round(width * ratio);
  element.height = Math.round(height * ratio);
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
  frame.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  frame.width = width;
  frame.height = height;
}
