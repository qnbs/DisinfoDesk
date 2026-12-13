import type { Author } from '../types';

export interface ViewportBounds {
  readonly width: number;
  readonly height: number;
}

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface AuthorGraphNode {
  readonly id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly radius: number;
  readonly data: Author;
}

export interface AuthorGraphLink {
  readonly sourceIndex: number;
  readonly targetIndex: number;
  readonly sharedTopics: readonly string[];
  readonly strength: number;
}

export interface AuthorNetworkModel {
  readonly nodes: AuthorGraphNode[];
  readonly links: AuthorGraphLink[];
  readonly linkCountById: ReadonlyMap<string, number>;
}

export const CANVAS_PADDING = 24;
export const HIT_RADIUS = 22;
export const STATIC_SETTLE_STEPS = 70;
export const SETTLED_ENERGY_EPSILON = 0.002;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function normalizeBounds(bounds: ViewportBounds): ViewportBounds {
  return {
    width: Math.max(bounds.width, 240),
    height: Math.max(bounds.height, 240),
  };
}

function clampAxis(value: number, limit: number): { pos: number; bounced: boolean } {
  if (value < CANVAS_PADDING) return { pos: CANVAS_PADDING, bounced: true };
  if (value > limit - CANVAS_PADDING) return { pos: limit - CANVAS_PADDING, bounced: true };
  return { pos: value, bounced: false };
}

function createInitialNodes(authors: readonly Author[], bounds: ViewportBounds): AuthorGraphNode[] {
  const cx = bounds.width / 2;
  const cy = bounds.height / 2;
  const maxRadius = Math.max(40, Math.min(bounds.width, bounds.height) * 0.38);
  const count = Math.max(1, authors.length);

  return authors.map((author, index) => {
    const radius = maxRadius * Math.sqrt((index + 0.5) / count);
    const angle = index * GOLDEN_ANGLE;
    return {
      id: author.id,
      x: clampAxis(cx + Math.cos(angle) * radius, bounds.width).pos,
      y: clampAxis(cy + Math.sin(angle) * radius, bounds.height).pos,
      vx: 0,
      vy: 0,
      radius: 5.5,
      data: author,
    };
  });
}

function findSharedTopics(
  left: ReadonlyMap<string, string>,
  right: ReadonlyMap<string, string>,
): string[] {
  const shared: string[] = [];
  for (const [norm, label] of left) {
    if (right.has(norm)) shared.push(label);
  }
  return shared;
}

function buildSharedTopicLinks(authors: readonly Author[]): {
  links: AuthorGraphLink[];
  linkCountById: Map<string, number>;
} {
  const topicMaps = authors.map(
    (author) => new Map(author.focusAreas.map((area) => [area.trim().toLowerCase(), area])),
  );
  const links: AuthorGraphLink[] = [];
  const linkCountById = new Map<string, number>(authors.map((a) => [a.id, 0]));

  for (let i = 0; i < authors.length; i += 1) {
    for (let j = i + 1; j < authors.length; j += 1) {
      const sharedTopics = findSharedTopics(topicMaps[i], topicMaps[j]);
      if (sharedTopics.length === 0) continue;
      links.push({
        sourceIndex: i,
        targetIndex: j,
        sharedTopics,
        strength: sharedTopics.length * 0.015,
      });
      linkCountById.set(authors[i].id, (linkCountById.get(authors[i].id) ?? 0) + 1);
      linkCountById.set(authors[j].id, (linkCountById.get(authors[j].id) ?? 0) + 1);
    }
  }

  return { links, linkCountById };
}

/**
 * Builds a deterministic initial layout and shared-topic edge list for the Author Network Graph (#376).
 * Edges indicate shared catalog focus areas only, never personal relationships or endorsement.
 */
export function buildAuthorNetworkModel(
  authors: readonly Author[],
  bounds: ViewportBounds,
): AuthorNetworkModel {
  const safe = normalizeBounds(bounds);
  const nodes = createInitialNodes(authors, safe);
  const { links, linkCountById } = buildSharedTopicLinks(authors);
  return { nodes, links, linkCountById };
}

function applyPairRepulsion(first: AuthorGraphNode, second: AuthorGraphNode): void {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const distSq = dx * dx + dy * dy;
  if (distSq <= 0.01 || distSq >= 6400) return;
  const dist = Math.sqrt(distSq);
  const push = (1 - dist / 80) * 0.25;
  const fx = (dx / dist) * push;
  const fy = (dy / dist) * push;
  first.vx -= fx;
  first.vy -= fy;
  second.vx += fx;
  second.vy += fy;
}

function applyNodeRepulsion(nodes: readonly AuthorGraphNode[]): void {
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      applyPairRepulsion(nodes[i], nodes[j]);
    }
  }
}

function applyLinkAttraction(
  nodes: readonly AuthorGraphNode[],
  links: readonly AuthorGraphLink[],
): void {
  for (const link of links) {
    const source = nodes[link.sourceIndex];
    const target = nodes[link.targetIndex];
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 45 || dist >= 240) continue;
    const fx = (dx / dist) * link.strength;
    const fy = (dy / dist) * link.strength;
    source.vx += fx;
    source.vy += fy;
    target.vx -= fx;
    target.vy -= fy;
  }
}

function integrateNodes(nodes: readonly AuthorGraphNode[], bounds: ViewportBounds): number {
  let kineticEnergy = 0;
  for (const node of nodes) {
    node.x += node.vx;
    node.y += node.vy;
    node.vx *= 0.88;
    node.vy *= 0.88;
    const clampedX = clampAxis(node.x, bounds.width);
    const clampedY = clampAxis(node.y, bounds.height);
    node.x = clampedX.pos;
    node.y = clampedY.pos;
    if (clampedX.bounced) node.vx *= -0.5;
    if (clampedY.bounced) node.vy *= -0.5;
    kineticEnergy += node.vx * node.vx + node.vy * node.vy;
  }
  return kineticEnergy;
}

/** Runs bounded deterministic layout ticks with safe zero-distance guards and returns residual kinetic energy. */
export function stepAuthorNetworkPhysics(
  model: Pick<AuthorNetworkModel, 'nodes' | 'links'>,
  bounds: ViewportBounds,
  steps = 1,
): number {
  const safe = normalizeBounds(bounds);
  let energy = 0;
  for (let step = 0; step < steps; step += 1) {
    applyNodeRepulsion(model.nodes);
    applyLinkAttraction(model.nodes, model.links);
    energy = integrateNodes(model.nodes, safe);
  }
  return energy;
}

export function findAuthorNodeAtPoint(
  nodes: readonly AuthorGraphNode[],
  point: Point2D,
): AuthorGraphNode | null {
  let closest: AuthorGraphNode | null = null;
  let bestDist = HIT_RADIUS;
  for (const node of nodes) {
    const dist = Math.hypot(node.x - point.x, node.y - point.y);
    if (dist < bestDist) {
      bestDist = dist;
      closest = node;
    }
  }
  return closest;
}
