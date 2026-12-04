import type { Agent, AgentState, AgentType, Dimensions, RenderMode, SimulationWorld } from './seirEngine';

export interface RenderOptions {
  readonly mode: RenderMode;
  readonly timeMs: number;
  readonly reducedMotion: boolean;
  readonly appearance: 'dark' | 'light';
}

type RGB = readonly [number, number, number];

interface SimulationPalette {
  background: string;
  grid: string;
  agents: Record<AgentState, string>;
  infected: RGB;
  incubating: RGB;
  network: RGB;
  skeptic: string;
  influencer: string;
  particles: Readonly<Record<string, string>>;
}

const PALETTES: Record<'dark' | 'light', SimulationPalette> = {
  dark: {
    background: '#020617',
    grid: 'rgba(30, 41, 59, 0.7)',
    agents: { INFECTED: '#ef4444', INCUBATING: '#f59e0b', RECOVERED: '#10b981', SUSCEPTIBLE: '#94a3b8' },
    infected: [239, 68, 68],
    incubating: [245, 158, 11],
    network: [56, 189, 248],
    skeptic: '#38bdf8',
    influencer: '#f8fafc',
    particles: {},
  },
  light: {
    background: '#f5f7fb',
    grid: 'rgba(100, 116, 139, 0.28)',
    agents: { INFECTED: '#b91c1c', INCUBATING: '#a16207', RECOVERED: '#047857', SUSCEPTIBLE: '#475569' },
    infected: [185, 28, 28],
    incubating: [161, 98, 7],
    network: [14, 116, 144],
    skeptic: '#0e7490',
    influencer: '#17253a',
    particles: { '#ef4444': '#b91c1c', '#10b981': '#047857' },
  },
};

const rgba = ([red, green, blue]: RGB, alpha: number) => `rgba(${red}, ${green}, ${blue}, ${alpha})`;

const AGENT_RADIUS: Record<AgentType, number> = {
  INFLUENCER: 8,
  BOT: 4.5,
  SKEPTIC: 5,
  NORMAL: 5,
};

function drawBackdrop(ctx: CanvasRenderingContext2D, size: Dimensions, palette: SimulationPalette): void {
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, size.width, size.height);

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= size.width; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size.height);
  }
  for (let y = 0; y <= size.height; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(size.width, y);
  }
  ctx.stroke();
}

function edgeAppearance(a: Agent, b: Agent, alpha: number, palette: SimulationPalette): { color: string; width: number } {
  const aInf = a.state === 'INFECTED';
  const bInf = b.state === 'INFECTED';
  if (aInf && bInf) return { color: rgba(palette.infected, alpha * 0.7), width: 1.3 };
  if (aInf || bInf) return { color: rgba(palette.incubating, alpha * 0.55), width: 1.3 };
  return { color: rgba(palette.network, alpha * 0.16), width: 0.8 };
}

function drawNetworkEdges(ctx: CanvasRenderingContext2D, world: SimulationWorld, palette: SimulationPalette): void {
  const linkDist = 86;
  const linkSq = linkDist * linkDist;
  const { agents } = world;

  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i];
    for (let j = i + 1; j < agents.length; j += 1) {
      const b = agents[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= linkSq) continue;

      const style = edgeAppearance(a, b, 1 - Math.sqrt(distSq) / linkDist, palette);
      ctx.strokeStyle = style.color;
      ctx.lineWidth = style.width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawPlume(ctx: CanvasRenderingContext2D, agent: Agent, palette: SimulationPalette): void {
  const isInfected = agent.state === 'INFECTED';
  const radius = isInfected ? 68 : 44;
  const grad = ctx.createRadialGradient(agent.x, agent.y, 0, agent.x, agent.y, radius);
  if (isInfected) {
    grad.addColorStop(0, rgba(palette.infected, 0.36));
    grad.addColorStop(0.55, rgba(palette.infected, 0.12));
    grad.addColorStop(1, rgba(palette.infected, 0));
  } else {
    grad.addColorStop(0, rgba(palette.incubating, 0.28));
    grad.addColorStop(1, rgba(palette.incubating, 0));
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeatmapPlumes(ctx: CanvasRenderingContext2D, world: SimulationWorld, palette: SimulationPalette): void {
  for (const agent of world.agents) {
    if (agent.state === 'INFECTED' || agent.state === 'INCUBATING') {
      drawPlume(ctx, agent, palette);
    }
  }
}

function drawAgentAura(
  ctx: CanvasRenderingContext2D,
  agent: Agent,
  shape: { radius: number; pulse: number },
  palette: SimulationPalette,
): void {
  if (agent.state !== 'INFECTED' && agent.state !== 'INCUBATING') return;
  ctx.beginPath();
  ctx.arc(agent.x, agent.y, shape.radius + 5 + shape.pulse, 0, Math.PI * 2);
  ctx.strokeStyle = agent.state === 'INFECTED' ? rgba(palette.infected, 0.35) : rgba(palette.incubating, 0.32);
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawAgent(ctx: CanvasRenderingContext2D, agent: Agent, pulse: number, palette: SimulationPalette): void {
  const radius = AGENT_RADIUS[agent.type];
  drawAgentAura(ctx, agent, { radius, pulse }, palette);

  if (agent.type === 'SKEPTIC') {
    ctx.beginPath();
    ctx.arc(agent.x, agent.y, radius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = palette.skeptic;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = palette.agents[agent.state];
  ctx.beginPath();
  ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (agent.type === 'INFLUENCER') {
    ctx.strokeStyle = palette.influencer;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawAgents(ctx: CanvasRenderingContext2D, world: SimulationWorld, options: RenderOptions, palette: SimulationPalette): void {
  const pulse = options.reducedMotion ? 0 : Math.sin(options.timeMs * 0.006) * 2.2;
  for (const agent of world.agents) {
    drawAgent(ctx, agent, pulse, palette);
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, world: SimulationWorld, palette: SimulationPalette): void {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = palette.particles[p.color] ?? p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: SimulationWorld,
  options: RenderOptions,
): void {
  const palette = PALETTES[options.appearance];
  drawBackdrop(ctx, world, palette);
  if (options.mode === 'HEATMAP') {
    drawHeatmapPlumes(ctx, world, palette);
  } else {
    drawNetworkEdges(ctx, world, palette);
  }
  drawAgents(ctx, world, options, palette);
  drawParticles(ctx, world, palette);
}
