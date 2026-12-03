import type { Agent, AgentState, AgentType, Dimensions, RenderMode, SimulationWorld } from './seirEngine';

export interface RenderOptions {
  readonly mode: RenderMode;
  readonly timeMs: number;
  readonly reducedMotion: boolean;
}

const AGENT_COLOR: Record<AgentState, string> = {
  INFECTED: '#ef4444',
  INCUBATING: '#f59e0b',
  RECOVERED: '#10b981',
  SUSCEPTIBLE: '#94a3b8',
};

const AGENT_RADIUS: Record<AgentType, number> = {
  INFLUENCER: 8,
  BOT: 4.5,
  SKEPTIC: 5,
  NORMAL: 5,
};

function drawBackdrop(ctx: CanvasRenderingContext2D, size: Dimensions): void {
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, size.width, size.height);

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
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

function edgeAppearance(a: Agent, b: Agent, alpha: number): { color: string; width: number } {
  const aInf = a.state === 'INFECTED';
  const bInf = b.state === 'INFECTED';
  if (aInf && bInf) return { color: `rgba(239, 68, 68, ${alpha * 0.7})`, width: 1.3 };
  if (aInf || bInf) return { color: `rgba(245, 158, 11, ${alpha * 0.55})`, width: 1.3 };
  return { color: `rgba(56, 189, 248, ${alpha * 0.16})`, width: 0.8 };
}

function drawNetworkEdges(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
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

      const style = edgeAppearance(a, b, 1 - Math.sqrt(distSq) / linkDist);
      ctx.strokeStyle = style.color;
      ctx.lineWidth = style.width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawPlume(ctx: CanvasRenderingContext2D, agent: Agent): void {
  const isInfected = agent.state === 'INFECTED';
  const radius = isInfected ? 68 : 44;
  const grad = ctx.createRadialGradient(agent.x, agent.y, 0, agent.x, agent.y, radius);
  if (isInfected) {
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
    grad.addColorStop(0.55, 'rgba(239, 68, 68, 0.12)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  } else {
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeatmapPlumes(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  for (const agent of world.agents) {
    if (agent.state === 'INFECTED' || agent.state === 'INCUBATING') {
      drawPlume(ctx, agent);
    }
  }
}

function drawAgentAura(ctx: CanvasRenderingContext2D, agent: Agent, radius: number, pulse: number): void {
  if (agent.state !== 'INFECTED' && agent.state !== 'INCUBATING') return;
  ctx.beginPath();
  ctx.arc(agent.x, agent.y, radius + 5 + pulse, 0, Math.PI * 2);
  ctx.strokeStyle = agent.state === 'INFECTED' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(245, 158, 11, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawAgent(ctx: CanvasRenderingContext2D, agent: Agent, pulse: number): void {
  const radius = AGENT_RADIUS[agent.type];
  drawAgentAura(ctx, agent, radius, pulse);

  if (agent.type === 'SKEPTIC') {
    ctx.beginPath();
    ctx.arc(agent.x, agent.y, radius + 3, 0, Math.PI * 2);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = AGENT_COLOR[agent.state];
  ctx.beginPath();
  ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (agent.type === 'INFLUENCER') {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawAgents(ctx: CanvasRenderingContext2D, world: SimulationWorld, options: RenderOptions): void {
  const pulse = options.reducedMotion ? 0 : Math.sin(options.timeMs * 0.006) * 2.2;
  for (const agent of world.agents) {
    drawAgent(ctx, agent, pulse);
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  for (const p of world.particles) {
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
  options: RenderOptions,
): void {
  drawBackdrop(ctx, world);
  if (options.mode === 'HEATMAP') {
    drawHeatmapPlumes(ctx, world);
  } else {
    drawNetworkEdges(ctx, world);
  }
  drawAgents(ctx, world, options);
  drawParticles(ctx, world);
}
