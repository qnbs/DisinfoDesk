import { TIER_COLOR, type Tier } from './catalog';

/** Drawing of the catalog sphere on a 2D canvas; the loop and the component are in `CatalogSphere.tsx`. */

export interface Point { x: number; y: number; z: number }
export interface Frame { ctx: CanvasRenderingContext2D; width: number; height: number }
/** Where and how the sphere is drawn in one frame. */
interface View { cx: number; cy: number; radius: number; angle: number; time: number }

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Tilt towards the viewer, so that the poles are not on the edge. */
const TILT = 0.42;
/** Radians per millisecond: one turn in about 50 seconds. */
const SPIN = 0.000125;
/** Depth from which a point counts as being at the front. */
const FRONT = 0.55;
const TAU = Math.PI * 2;

interface Spot { x: number; y: number }

/** Starts a path along a circle, or along part of it. */
function circle(ctx: CanvasRenderingContext2D, center: Spot, radius: number, span: readonly [number, number] = [0, TAU]) {
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, span[0], span[1]);
}

/** `count` points spread evenly over a sphere (Fibonacci lattice): the same every time, nothing random. */
export function spherePoints(count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    return { x: Math.cos(GOLDEN_ANGLE * i) * ring, y, z: Math.sin(GOLDEN_ANGLE * i) * ring };
  });
}

const LATTICE = spherePoints(360);

/** Screen position and depth (0 at the back, 1 at the front) of a point of the turned and tilted sphere. */
function project(point: Point, view: View) {
  const x = point.x * Math.cos(view.angle) - point.z * Math.sin(view.angle);
  const z = point.z * Math.cos(view.angle) + point.x * Math.sin(view.angle);
  const y = point.y * Math.cos(TILT) - z * Math.sin(TILT);
  const depth = (z * Math.cos(TILT) + point.y * Math.sin(TILT) + 1) / 2;
  return { x: view.cx + x * view.radius, y: view.cy + y * view.radius, depth };
}

/** A point on the circle around the centre, at the given angle and distance. */
const onCircle = (view: View, angle: number, distance: number): Spot => ({ x: view.cx + Math.cos(angle) * distance, y: view.cy + Math.sin(angle) * distance });

/** The rings around the sphere: a dotted orbit, a sweeping arc and four ticks. */
function drawHud(ctx: CanvasRenderingContext2D, view: View) {
  const center = { x: view.cx, y: view.cy };
  const orbit = view.radius + 18;
  const sweep = view.time * 0.0007;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.28)';
  ctx.setLineDash([2, 9]);
  ctx.lineDashOffset = -view.time / 80;
  circle(ctx, center, orbit);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.beginPath();
  for (const angle of [0, TAU / 4, TAU / 2, (3 * TAU) / 4]) {
    const [inner, outer] = [onCircle(view, angle, orbit + 6), onCircle(view, angle, orbit + 14)];
    ctx.moveTo(inner.x, inner.y);
    ctx.lineTo(outer.x, outer.y);
  }
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
  circle(ctx, center, orbit, [sweep, sweep + 0.7]);
  ctx.stroke();
  ctx.restore();
}

function drawLattice(ctx: CanvasRenderingContext2D, view: View) {
  for (const point of LATTICE) {
    const { x, y, depth } = project(point, view);
    ctx.fillStyle = `rgba(100, 116, 139, ${(0.06 + depth * 0.32).toFixed(3)})`;
    ctx.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
  }
}

/** The most severe level pulses at the front of the sphere, and only while it turns. */
const pulses = (tier: Tier, depth: number, time: number): boolean => tier === 'extreme' && depth > FRONT && time > 0;

function drawPulse(ctx: CanvasRenderingContext2D, at: Spot, time: number) {
  const phase = (time / 1600) % 1;
  ctx.shadowBlur = 0;
  ctx.globalAlpha = (1 - phase) * 0.7;
  ctx.strokeStyle = TIER_COLOR.extreme;
  circle(ctx, at, 4 + phase * 10);
  ctx.stroke();
}

/** One point per entry, the back ones first. */
function drawEntries(ctx: CanvasRenderingContext2D, entries: readonly Tier[], places: readonly Point[], view: View) {
  const projected = entries.map((tier, i) => ({ tier, ...project(places[i], view) })).sort((a, b) => a.depth - b.depth);
  for (const { tier, x, y, depth } of projected) {
    ctx.globalAlpha = 0.2 + depth * 0.8;
    ctx.fillStyle = TIER_COLOR[tier];
    ctx.shadowColor = TIER_COLOR[tier];
    ctx.shadowBlur = depth > FRONT ? 10 : 0;
    circle(ctx, { x, y }, 1.4 + depth * 2.4);
    ctx.fill();
    if (pulses(tier, depth, view.time)) drawPulse(ctx, { x, y }, view.time);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

export function draw({ ctx, width, height }: Frame, entries: readonly Tier[], places: readonly Point[], time: number) {
  const view: View = { cx: width / 2, cy: height / 2, radius: Math.max(0, Math.min(width, height) / 2 - 34), angle: time * SPIN, time };
  ctx.clearRect(0, 0, width, height);
  drawHud(ctx, view);
  drawLattice(ctx, view);
  drawEntries(ctx, entries, places, view);
}

export function fit(element: HTMLCanvasElement, frame: Frame) {
  const { width, height } = (element.parentElement ?? element).getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  element.width = Math.round(width * ratio);
  element.height = Math.round(height * ratio);
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
  frame.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  frame.width = width;
  frame.height = height;
}
