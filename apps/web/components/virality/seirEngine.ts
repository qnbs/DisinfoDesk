import type { SimulationParams } from '../../types';

export type AgentType = 'NORMAL' | 'INFLUENCER' | 'BOT' | 'SKEPTIC';
export type AgentState = 'SUSCEPTIBLE' | 'INCUBATING' | 'INFECTED' | 'RECOVERED';
export type RenderMode = 'NETWORK' | 'HEATMAP';
export type InteractionTool = 'OBSERVE' | 'CURE' | 'INFECT';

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

function classifyRole(index: number, roll: number): AgentType {
  if (index < 4) return 'BOT';
  if (roll > 0.95) return 'INFLUENCER';
  if (roll > 0.86) return 'BOT';
  if (roll > 0.72) return 'SKEPTIC';
  return 'NORMAL';
}

export function createWorld(width: number, height: number, count: number, seed = 20261202): SimulationWorld {
  const safeW = Math.max(width, 240);
  const safeH = Math.max(height, 240);
  const rng = createRng(seed);
  const agents: Agent[] = [];

  for (let i = 0; i < count; i += 1) {
    const type = classifyRole(i, rng());
    const isPatientZero = i < 4;
    const speed = type === 'BOT' ? 1.8 : type === 'INFLUENCER' ? 0.35 : 0.75;
    const x = isPatientZero ? safeW * (0.35 + rng() * 0.3) : 24 + rng() * (safeW - 48);
    const y = isPatientZero ? safeH * (0.35 + rng() * 0.3) : 24 + rng() * (safeH - 48);

    agents.push({
      id: i,
      x,
      y,
      vx: (rng() - 0.5) * speed * 2,
      vy: (rng() - 0.5) * speed * 2,
      type,
      state: isPatientZero ? 'INFECTED' : 'SUSCEPTIBLE',
      infectionTimer: isPatientZero ? 650 : 0,
      incubationTimer: 0,
      resistance: type === 'SKEPTIC' ? 0.85 : type === 'INFLUENCER' ? 0.25 : 0.15 + rng() * 0.35,
      affinity: rng(),
    });
  }

  return { width: safeW, height: safeH, agents, particles: [], rng };
}

export function resizeWorld(world: SimulationWorld, nextWidth: number, nextHeight: number): void {
  const safeW = Math.max(nextWidth, 240);
  const safeH = Math.max(nextHeight, 240);
  const scaleX = safeW / world.width;
  const scaleY = safeH / world.height;
  for (const agent of world.agents) {
    agent.x = Math.min(safeW - 12, Math.max(12, agent.x * scaleX));
    agent.y = Math.min(safeH - 12, Math.max(12, agent.y * scaleY));
  }
  world.width = safeW;
  world.height = safeH;
}

function spawnBurst(world: SimulationWorld, x: number, y: number, color: string, count: number): void {
  if (world.particles.length > 180) return;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + world.rng() * 0.4;
    const speed = 1.2 + world.rng() * 2.4;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color,
      size: 1.8 + world.rng() * 1.8,
    });
  }
}

function advanceMotion(agent: Agent, world: SimulationWorld, echoChamberDensity: number): void {
  if (echoChamberDensity > 45 && agent.type !== 'INFLUENCER') {
    const targetX = 24 + agent.affinity * (world.width - 48);
    agent.vx += (targetX - agent.x) * 0.00045 * (echoChamberDensity / 100);
  }
  const maxSpeed = agent.type === 'BOT' ? 2.4 : agent.type === 'INFLUENCER' ? 0.6 : 1.3;
  agent.vx = Math.max(-maxSpeed, Math.min(maxSpeed, agent.vx));
  agent.vy = Math.max(-maxSpeed, Math.min(maxSpeed, agent.vy));
  agent.x += agent.vx;
  agent.y += agent.vy;

  if (agent.x < 14 || agent.x > world.width - 14) {
    agent.vx *= -1;
    agent.x = Math.max(14, Math.min(world.width - 14, agent.x));
  }
  if (agent.y < 14 || agent.y > world.height - 14) {
    agent.vy *= -1;
    agent.y = Math.max(14, Math.min(world.height - 14, agent.y));
  }
}

function tryTransmit(source: Agent, target: Agent, params: SimulationParams, rng: () => number): void {
  if (source.state !== 'INFECTED' || target.state !== 'SUSCEPTIBLE') return;
  const boost = source.type === 'BOT' ? 1.5 : source.type === 'INFLUENCER' ? 1.35 : 1;
  const vectorForce = (0.014 + (params.emotionalPayload * 0.55 + params.visualProof * 0.45) / 2800) * boost;
  const prob = vectorForce * (1 - target.resistance);
  if (rng() < prob) {
    target.state = 'INCUBATING';
    target.incubationTimer = Math.max(20, Math.round(90 - params.novelty * 0.55));
  }
}

export function stepWorld(world: SimulationWorld, params: SimulationParams): void {
  const infectionRadius = 46 + params.echoChamberDensity * 0.55;
  const radiusSq = infectionRadius * infectionRadius;
  const { agents } = world;

  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i];
    advanceMotion(a, world, params.echoChamberDensity);

    for (let j = i + 1; j < agents.length; j += 1) {
      const b = agents[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy < radiusSq) {
        tryTransmit(a, b, params, world.rng);
        tryTransmit(b, a, params, world.rng);
      }
    }

    if (a.state === 'INCUBATING') {
      a.incubationTimer -= 1;
      if (a.incubationTimer <= 0) {
        a.state = 'INFECTED';
        a.infectionTimer = 360 + Math.round(params.novelty * 4);
      }
    } else if (a.state === 'INFECTED' && a.type !== 'BOT') {
      a.infectionTimer -= 1;
      if (a.infectionTimer <= 0) {
        a.state = 'RECOVERED';
      }
    }
  }

  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.025;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
}

export function applyTool(world: SimulationWorld, x: number, y: number, tool: InteractionTool): number {
  if (tool === 'OBSERVE') return 0;
  const radiusSq = 95 * 95;
  let affected = 0;

  if (tool === 'CURE') {
    spawnBurst(world, x, y, '#10b981', 14);
    for (const a of world.agents) {
      const dx = a.x - x;
      const dy = a.y - y;
      if (dx * dx + dy * dy < radiusSq && (a.state === 'INFECTED' || a.state === 'INCUBATING')) {
        a.state = 'RECOVERED';
        a.infectionTimer = 0;
        affected += 1;
      }
    }
  } else {
    spawnBurst(world, x, y, '#ef4444', 14);
    for (const a of world.agents) {
      const dx = a.x - x;
      const dy = a.y - y;
      if (dx * dx + dy * dy < radiusSq && a.state === 'SUSCEPTIBLE') {
        a.state = 'INFECTED';
        a.infectionTimer = 500;
        affected += 1;
      }
    }
  }
  return affected;
}

export function measureWorld(world: SimulationWorld): PopulationStats {
  let susceptible = 0;
  let incubating = 0;
  let infected = 0;
  let recovered = 0;
  for (const a of world.agents) {
    if (a.state === 'INFECTED') infected += 1;
    else if (a.state === 'INCUBATING') incubating += 1;
    else if (a.state === 'RECOVERED') recovered += 1;
    else susceptible += 1;
  }
  return { susceptible, incubating, infected, recovered, total: world.agents.length };
}

// --- CANVAS RENDERING ---

function drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = 0; y <= height; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
}

function drawNetworkEdges(ctx: CanvasRenderingContext2D, agents: readonly Agent[]): void {
  const linkDist = 86;
  const linkSq = linkDist * linkDist;

  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i];
    for (let j = i + 1; j < agents.length; j += 1) {
      const b = agents[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= linkSq) continue;

      const alpha = 1 - Math.sqrt(distSq) / linkDist;
      if (a.state === 'INFECTED' && b.state === 'INFECTED') {
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.7})`;
      } else if (a.state === 'INFECTED' || b.state === 'INFECTED') {
        ctx.strokeStyle = `rgba(245, 158, 11, ${alpha * 0.55})`;
      } else {
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.16})`;
      }
      ctx.lineWidth = a.state === 'INFECTED' || b.state === 'INFECTED' ? 1.3 : 0.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawHeatmapPlumes(ctx: CanvasRenderingContext2D, agents: readonly Agent[]): void {
  for (const a of agents) {
    if (a.state !== 'INFECTED' && a.state !== 'INCUBATING') continue;
    const radius = a.state === 'INFECTED' ? 68 : 44;
    const grad = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, radius);
    if (a.state === 'INFECTED') {
      grad.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
      grad.addColorStop(0.55, 'rgba(239, 68, 68, 0.12)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    } else {
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function agentColor(state: AgentState): string {
  switch (state) {
    case 'INFECTED': return '#ef4444';
    case 'INCUBATING': return '#f59e0b';
    case 'RECOVERED': return '#10b981';
    default: return '#94a3b8';
  }
}

function drawAgents(ctx: CanvasRenderingContext2D, agents: readonly Agent[], timeMs: number, reducedMotion: boolean): void {
  const pulse = reducedMotion ? 0 : Math.sin(timeMs * 0.006) * 2.2;

  for (const a of agents) {
    const radius = a.type === 'INFLUENCER' ? 8 : a.type === 'BOT' ? 4.5 : 5;
    const color = agentColor(a.state);

    if (a.state === 'INFECTED' || a.state === 'INCUBATING') {
      ctx.beginPath();
      ctx.arc(a.x, a.y, radius + 5 + pulse, 0, Math.PI * 2);
      ctx.strokeStyle = a.state === 'INFECTED' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(245, 158, 11, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    if (a.type === 'SKEPTIC') {
      ctx.beginPath();
      ctx.arc(a.x, a.y, radius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (a.type === 'INFLUENCER') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: readonly ShockParticle[]): void {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: SimulationWorld,
  mode: RenderMode,
  timeMs: number,
  reducedMotion: boolean,
): void {
  drawBackdrop(ctx, world.width, world.height);
  if (mode === 'HEATMAP') {
    drawHeatmapPlumes(ctx, world.agents);
  } else {
    drawNetworkEdges(ctx, world.agents);
  }
  drawAgents(ctx, world.agents, timeMs, reducedMotion);
  drawParticles(ctx, world.particles);
}
