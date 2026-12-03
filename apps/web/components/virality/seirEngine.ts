import type { SimulationParams } from '../../types';

export type AgentType = 'NORMAL' | 'INFLUENCER' | 'BOT' | 'SKEPTIC';
export type AgentState = 'SUSCEPTIBLE' | 'INCUBATING' | 'INFECTED' | 'RECOVERED';
export type RenderMode = 'NETWORK' | 'HEATMAP';
export type InteractionTool = 'OBSERVE' | 'CURE' | 'INFECT';

export interface Dimensions {
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface WorldConfig {
  readonly size: Dimensions;
  readonly count: number;
  readonly seed?: number;
}

export interface ToolAction {
  readonly origin: Point;
  readonly tool: InteractionTool;
}

export interface FixedStepClock {
  lastFrameMs: number | null;
  accumulatorMs: number;
}

export interface FrameAdvanceRequest {
  readonly nowMs: number;
  readonly paused: boolean;
}

interface BurstSpec {
  readonly origin: Point;
  readonly color: string;
  readonly count: number;
}

interface AgentSeedContext {
  readonly index: number;
  readonly size: Dimensions;
  readonly rng: () => number;
}

interface RadiusTarget {
  readonly origin: Point;
  readonly radiusSq: number;
}

export interface Agent {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: AgentType;
  state: AgentState;
  infectionTimer: number;
  incubationTimer: number;
  resistance: number;
  affinity: number;
}

export interface ShockParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface PopulationStats {
  susceptible: number;
  incubating: number;
  infected: number;
  recovered: number;
  total: number;
}

export interface SimulationWorld {
  width: number;
  height: number;
  agents: Agent[];
  particles: ShockParticle[];
  rng: () => number;
}

/** Exact integer tick interval (16 ms ≈ 62.5 Hz) and bounded catch-up ceiling (96 ms = 6 steps) to avoid float drift. */
export const FIXED_STEP_MS = 16;
export const MAX_FRAME_DELTA_MS = 96;

const INITIAL_SPEED: Record<AgentType, number> = {
  BOT: 1.8,
  INFLUENCER: 0.35,
  SKEPTIC: 0.75,
  NORMAL: 0.75,
};

const MAX_SPEED: Record<AgentType, number> = {
  BOT: 2.4,
  INFLUENCER: 0.6,
  SKEPTIC: 1.3,
  NORMAL: 1.3,
};

const TRANSMISSION_BOOST: Record<AgentType, number> = {
  BOT: 1.5,
  INFLUENCER: 1.35,
  SKEPTIC: 1,
  NORMAL: 1,
};

const TOOL_BURST_COLOR: Record<Exclude<InteractionTool, 'OBSERVE'>, string> = {
  CURE: '#10b981',
  INFECT: '#ef4444',
};

export function createFixedClock(): FixedStepClock {
  return { lastFrameMs: null, accumulatorMs: 0 };
}

export function resetFixedClock(clock: FixedStepClock): void {
  clock.lastFrameMs = null;
  clock.accumulatorMs = 0;
}

/**
 * Computes how many fixed-interval simulation steps to execute for the current animation frame.
 * Resets cleanly when paused and caps elapsed time to prevent catch-up spikes after tab switching.
 */
export function consumeFixedSteps(clock: FixedStepClock, frame: FrameAdvanceRequest): number {
  if (frame.paused) {
    resetFixedClock(clock);
    return 0;
  }
  if (clock.lastFrameMs === null) {
    clock.lastFrameMs = frame.nowMs;
    return 0;
  }
  const rawDelta = Math.max(0, frame.nowMs - clock.lastFrameMs);
  clock.lastFrameMs = frame.nowMs;
  clock.accumulatorMs += Math.min(rawDelta, MAX_FRAME_DELTA_MS);

  const steps = Math.floor(clock.accumulatorMs / FIXED_STEP_MS);
  clock.accumulatorMs -= steps * FIXED_STEP_MS;
  return steps;
}

/** Deterministic Mulberry32 PRNG for reproducible tests and balanced initial layouts. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRole(ctx: AgentSeedContext): AgentType {
  if (ctx.index < 4) return 'BOT';
  const roll = ctx.rng();
  if (roll > 0.95) return 'INFLUENCER';
  if (roll > 0.86) return 'BOT';
  if (roll > 0.72) return 'SKEPTIC';
  return 'NORMAL';
}

function pickResistance(role: AgentType, rng: () => number): number {
  if (role === 'SKEPTIC') return 0.85;
  if (role === 'INFLUENCER') return 0.25;
  return 0.15 + rng() * 0.35;
}

function createAgent(ctx: AgentSeedContext): Agent {
  const type = pickRole(ctx);
  const isPatientZero = ctx.index < 4;
  const speed = INITIAL_SPEED[type];
  const { width, height } = ctx.size;

  return {
    id: ctx.index,
    x: isPatientZero ? width * (0.35 + ctx.rng() * 0.3) : 24 + ctx.rng() * (width - 48),
    y: isPatientZero ? height * (0.35 + ctx.rng() * 0.3) : 24 + ctx.rng() * (height - 48),
    vx: (ctx.rng() - 0.5) * speed * 2,
    vy: (ctx.rng() - 0.5) * speed * 2,
    type,
    state: isPatientZero ? 'INFECTED' : 'SUSCEPTIBLE',
    infectionTimer: isPatientZero ? 650 : 0,
    incubationTimer: 0,
    resistance: pickResistance(type, ctx.rng),
    affinity: ctx.rng(),
  };
}

export function createWorld(config: WorldConfig): SimulationWorld {
  const size: Dimensions = {
    width: Math.max(config.size.width, 240),
    height: Math.max(config.size.height, 240),
  };
  const rng = createRng(config.seed ?? 20261202);
  const agents: Agent[] = [];

  for (let index = 0; index < config.count; index += 1) {
    agents.push(createAgent({ index, size, rng }));
  }

  return { width: size.width, height: size.height, agents, particles: [], rng };
}

export function resizeWorld(world: SimulationWorld, size: Dimensions): void {
  const safeW = Math.max(size.width, 240);
  const safeH = Math.max(size.height, 240);
  const scaleX = safeW / world.width;
  const scaleY = safeH / world.height;

  for (const agent of world.agents) {
    agent.x = Math.min(safeW - 12, Math.max(12, agent.x * scaleX));
    agent.y = Math.min(safeH - 12, Math.max(12, agent.y * scaleY));
  }
  world.width = safeW;
  world.height = safeH;
}

function spawnBurst(world: SimulationWorld, spec: BurstSpec): void {
  if (world.particles.length > 180) return;
  for (let i = 0; i < spec.count; i += 1) {
    const angle = (Math.PI * 2 * i) / spec.count + world.rng() * 0.4;
    const speed = 1.2 + world.rng() * 2.4;
    world.particles.push({
      x: spec.origin.x,
      y: spec.origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color: spec.color,
      size: 1.8 + world.rng() * 1.8,
    });
  }
}

function clampHorizontal(agent: Agent, size: Dimensions): void {
  if (agent.x < 14) {
    agent.x = 14;
    agent.vx = Math.abs(agent.vx);
  } else if (agent.x > size.width - 14) {
    agent.x = size.width - 14;
    agent.vx = -Math.abs(agent.vx);
  }
}

function clampVertical(agent: Agent, size: Dimensions): void {
  if (agent.y < 14) {
    agent.y = 14;
    agent.vy = Math.abs(agent.vy);
  } else if (agent.y > size.height - 14) {
    agent.y = size.height - 14;
    agent.vy = -Math.abs(agent.vy);
  }
}

function advanceMotion(agent: Agent, world: SimulationWorld, params: SimulationParams): void {
  if (params.echoChamberDensity > 45 && agent.type !== 'INFLUENCER') {
    const targetX = 24 + agent.affinity * (world.width - 48);
    agent.vx += (targetX - agent.x) * 0.00045 * (params.echoChamberDensity / 100);
  }
  const maxSpeed = MAX_SPEED[agent.type];
  agent.vx = Math.max(-maxSpeed, Math.min(maxSpeed, agent.vx));
  agent.vy = Math.max(-maxSpeed, Math.min(maxSpeed, agent.vy));
  agent.x += agent.vx;
  agent.y += agent.vy;

  clampHorizontal(agent, world);
  clampVertical(agent, world);
}

function tryTransmit(source: Agent, target: Agent, params: SimulationParams, world: SimulationWorld): void {
  if (source.state !== 'INFECTED' || target.state !== 'SUSCEPTIBLE') return;
  const vectorForce =
    (0.014 + (params.emotionalPayload * 0.55 + params.visualProof * 0.45) / 2800) *
    TRANSMISSION_BOOST[source.type];
  if (world.rng() < vectorForce * (1 - target.resistance)) {
    target.state = 'INCUBATING';
    target.incubationTimer = Math.max(20, Math.round(90 - params.novelty * 0.55));
  }
}

function interactNeighbors(world: SimulationWorld, params: SimulationParams): void {
  const infectionRadius = 46 + params.echoChamberDensity * 0.55;
  const radiusSq = infectionRadius * infectionRadius;
  const { agents } = world;
  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i];
    for (let j = i + 1; j < agents.length; j += 1) {
      const b = agents[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy >= radiusSq) continue;
      tryTransmit(a, b, params, world);
      tryTransmit(b, a, params, world);
    }
  }
}

function advanceIncubation(agent: Agent, params: SimulationParams): void {
  agent.incubationTimer -= 1;
  if (agent.incubationTimer > 0) return;
  agent.state = 'INFECTED';
  agent.infectionTimer = 360 + Math.round(params.novelty * 4);
}

function advanceInfection(agent: Agent): void {
  if (agent.type === 'BOT') return;
  agent.infectionTimer -= 1;
  if (agent.infectionTimer <= 0) agent.state = 'RECOVERED';
}

function advanceLifecycle(agent: Agent, params: SimulationParams): void {
  if (agent.state === 'INCUBATING') {
    advanceIncubation(agent, params);
    return;
  }
  if (agent.state === 'INFECTED') advanceInfection(agent);
}

function advanceParticles(world: SimulationWorld): void {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.025;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
}

export function stepWorld(world: SimulationWorld, params: SimulationParams): void {
  for (const agent of world.agents) {
    advanceMotion(agent, world, params);
    advanceLifecycle(agent, params);
  }
  interactNeighbors(world, params);
  advanceParticles(world);
}

function isWithinRadius(agent: Agent, target: RadiusTarget): boolean {
  const dx = agent.x - target.origin.x;
  const dy = agent.y - target.origin.y;
  return dx * dx + dy * dy < target.radiusSq;
}

function applyCure(agent: Agent): boolean {
  if (agent.state !== 'INFECTED' && agent.state !== 'INCUBATING') return false;
  agent.state = 'RECOVERED';
  agent.infectionTimer = 0;
  return true;
}

function applyInfect(agent: Agent): boolean {
  if (agent.state !== 'SUSCEPTIBLE') return false;
  agent.state = 'INFECTED';
  agent.infectionTimer = 500;
  return true;
}

export function applyTool(world: SimulationWorld, action: ToolAction): number {
  if (action.tool === 'OBSERVE') return 0;
  const target: RadiusTarget = { origin: action.origin, radiusSq: 95 * 95 };
  spawnBurst(world, { origin: action.origin, color: TOOL_BURST_COLOR[action.tool], count: 14 });
  const mutate = action.tool === 'CURE' ? applyCure : applyInfect;

  let affected = 0;
  for (const agent of world.agents) {
    if (isWithinRadius(agent, target) && mutate(agent)) {
      affected += 1;
    }
  }
  return affected;
}

export function measureWorld(world: SimulationWorld): PopulationStats {
  const counts: Record<AgentState, number> = {
    SUSCEPTIBLE: 0,
    INCUBATING: 0,
    INFECTED: 0,
    RECOVERED: 0,
  };
  for (const agent of world.agents) {
    counts[agent.state] += 1;
  }
  return {
    susceptible: counts.SUSCEPTIBLE,
    incubating: counts.INCUBATING,
    infected: counts.INFECTED,
    recovered: counts.RECOVERED,
    total: world.agents.length,
  };
}
