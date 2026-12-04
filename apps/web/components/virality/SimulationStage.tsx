import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, Flame, Microscope, Network, Pause, Play, Shield, StepForward,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SimulationParams } from '../../types';
import { useReducedMotion } from '../ui/useReducedMotion';
import {
  applyTool,
  consumeFixedSteps,
  createFixedClock,
  createWorld,
  measureWorld,
  resetFixedClock,
  resizeWorld,
  stepWorld,
  type InteractionTool,
  type Point,
  type PopulationStats,
  type RenderMode,
  type SimulationWorld,
} from './seirEngine';
import { renderWorld } from './seirRenderer';

export interface SimulationStageProps {
  readonly params: SimulationParams;
  readonly mode: RenderMode;
  readonly tool: InteractionTool;
  readonly paused: boolean;
  readonly resetNonce: number;
  readonly onModeChange: (mode: RenderMode) => void;
  readonly onToolChange: (tool: InteractionTool) => void;
  readonly onTogglePause: () => void;
  readonly onStatsSample: (stats: PopulationStats) => void;
}

const TOOL_LABEL_KEY: Record<InteractionTool, string> = {
  OBSERVE: 'viralPage.sim.actions.observe',
  CURE: 'viralPage.sim.actions.cure',
  INFECT: 'viralPage.sim.actions.infect',
};

const StageHud: React.FC<{
  readonly stats: PopulationStats;
  readonly mode: RenderMode;
  readonly tool: InteractionTool;
  readonly reducedMotion: boolean;
}> = ({ stats, mode, tool, reducedMotion }) => {
  const { t } = useTranslation();

  return (
    <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-2 font-mono text-[11px] backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5 text-red-400">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-500" />
          {t('viralPage.sim.infected')}: <strong className="text-white">{stats.infected}</strong>
        </span>
        <span className="text-slate-400">·</span>
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-400" />
          {t('viralPage.sim.incubating')}: <strong className="text-white">{stats.incubating}</strong>
        </span>
        <span className="text-slate-400">·</span>
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />
          {t('viralPage.sim.recovered')}: <strong className="text-white">{stats.recovered}</strong>
        </span>
        <span className="text-slate-400">·</span>
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-slate-400" />
          {t('viralPage.sim.susceptible')}: <strong className="text-white">{stats.susceptible}</strong>
        </span>
      </div>

      <div className="rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-2 font-mono text-[10px] text-slate-300 backdrop-blur-md">
        <div>
          <span className="text-slate-400">{t('viralPage.sim.hud.mode')}:</span>{' '}
          <strong className="text-accent-cyan">
            {mode === 'NETWORK' ? t('viralPage.sim.modes.network') : t('viralPage.sim.modes.heatmap')}
          </strong>
        </div>
        <div>
          <span className="text-slate-400">{t('viralPage.sim.hud.tool')}:</span>{' '}
          <strong className="text-white">{t(TOOL_LABEL_KEY[tool])}</strong>
        </div>
        {reducedMotion && (
          <div className="mt-1 text-amber-300">{t('viralPage.sim.reducedMotionHint')}</div>
        )}
      </div>
    </div>
  );
};

const StageDock: React.FC<{
  readonly paused: boolean;
  readonly mode: RenderMode;
  readonly tool: InteractionTool;
  readonly onTogglePause: () => void;
  readonly onStep: () => void;
  readonly onModeChange: (mode: RenderMode) => void;
  readonly onToolChange: (tool: InteractionTool) => void;
  readonly onApplyToolCluster: () => void;
}> = ({ paused, mode, tool, onTogglePause, onStep, onModeChange, onToolChange, onApplyToolCluster }) => {
  const { t } = useTranslation();

  return (
    <div className="absolute bottom-4 left-1/2 z-10 flex max-w-[94%] -translate-x-1/2 items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-700 bg-slate-900/90 p-2 shadow-2xl backdrop-blur-md">
      <button
        type="button"
        aria-pressed={paused}
        aria-label={paused ? t('viralPage.sim.actions.play') : t('viralPage.sim.actions.pause')}
        title={paused ? t('viralPage.sim.actions.play') : t('viralPage.sim.actions.pause')}
        onClick={onTogglePause}
        className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg border transition-all ${paused ? 'appearance-dark-control border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-600 bg-slate-800 text-white hover:border-slate-500'}`}
      >
        {paused ? <Play size={16} aria-hidden="true" fill="currentColor" /> : <Pause size={16} aria-hidden="true" fill="currentColor" />}
      </button>

      <button
        type="button"
        aria-label={t('viralPage.sim.actions.step')}
        title={t('viralPage.sim.actions.step')}
        onClick={onStep}
        className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 transition-all hover:border-accent-cyan hover:text-white"
      >
        <StepForward size={16} aria-hidden="true" />
      </button>

      <div aria-hidden="true" className="mx-1 h-7 w-px bg-slate-700" />

      <button
        type="button"
        aria-pressed={mode === 'NETWORK'}
        aria-label={t('viralPage.sim.modes.network')}
        title={t('viralPage.sim.modes.network')}
        onClick={() => onModeChange('NETWORK')}
        className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg border transition-all ${mode === 'NETWORK' ? 'appearance-cyan-control border-accent-cyan bg-accent-cyan text-slate-950' : 'border-slate-600 bg-slate-800 text-slate-300 hover:text-white'}`}
      >
        <Network size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-pressed={mode === 'HEATMAP'}
        aria-label={t('viralPage.sim.modes.heatmap')}
        title={t('viralPage.sim.modes.heatmap')}
        onClick={() => onModeChange('HEATMAP')}
        className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg border transition-all ${mode === 'HEATMAP' ? 'border-red-400 bg-red-500 text-white' : 'border-slate-600 bg-slate-800 text-slate-300 hover:text-white'}`}
      >
        <Flame size={16} aria-hidden="true" />
      </button>

      <div aria-hidden="true" className="mx-1 h-7 w-px bg-slate-700" />

      <button
        type="button"
        aria-pressed={tool === 'OBSERVE'}
        aria-label={t('viralPage.sim.actions.observe')}
        title={t('viralPage.sim.actions.observe')}
        onClick={() => onToolChange('OBSERVE')}
        className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg border transition-all ${tool === 'OBSERVE' ? 'border-slate-400 bg-slate-700 text-white' : 'border-slate-600 bg-slate-800 text-slate-300 hover:text-white'}`}
      >
        <Microscope size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-pressed={tool === 'CURE'}
        aria-label={t('viralPage.sim.actions.cure')}
        title={t('viralPage.sim.actions.cure')}
        onClick={() => onToolChange('CURE')}
        className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg border transition-all ${tool === 'CURE' ? 'appearance-dark-control border-emerald-400 bg-emerald-400 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.4)]' : 'border-emerald-800 bg-emerald-950/40 text-emerald-400 hover:border-emerald-500'}`}
      >
        <Shield size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-pressed={tool === 'INFECT'}
        aria-label={t('viralPage.sim.actions.infect')}
        title={t('viralPage.sim.actions.infect')}
        onClick={() => onToolChange('INFECT')}
        className={`flex min-h-10 min-w-10 items-center justify-center rounded-lg border transition-all ${tool === 'INFECT' ? 'border-red-400 bg-red-500 text-white shadow-[0_0_14px_rgba(239,68,68,0.4)]' : 'border-red-800 bg-red-950/40 text-red-400 hover:border-red-500'}`}
      >
        <AlertTriangle size={16} aria-hidden="true" />
      </button>

      {tool !== 'OBSERVE' && (
        <button
          type="button"
          onClick={onApplyToolCluster}
          aria-label={tool === 'CURE' ? t('viralPage.sim.actions.applyCure') : t('viralPage.sim.actions.applyInfect')}
          className={`ml-1 min-h-10 shrink-0 rounded-lg border px-3 font-mono text-[11px] font-bold tracking-wide uppercase transition-all ${
            tool === 'CURE'
              ? 'appearance-dark-emerald-control border-emerald-400 bg-emerald-950/80 text-emerald-300 hover:bg-emerald-900/80'
              : 'border-red-400 bg-red-950/80 text-red-200 hover:bg-red-900/80'
          }`}
        >
          {tool === 'CURE' ? t('viralPage.sim.actions.applyCureShort') : t('viralPage.sim.actions.applyInfectShort')}
        </button>
      )}
    </div>
  );
};

const StageLegend: React.FC<{ readonly tool: InteractionTool }> = ({ tool }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-2.5 font-mono text-[11px] text-slate-300">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-slate-400" />
          {t('viralPage.sim.legend.susceptible')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          {t('viralPage.sim.legend.incubating')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-red-500" />
          {t('viralPage.sim.legend.infected')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          {t('viralPage.sim.legend.recovered')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border-2 border-sky-400 bg-slate-900" />
          {t('viralPage.sim.legend.skeptic')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-3 w-3 rounded-full border-2 border-white bg-slate-400" />
          {t('viralPage.sim.legend.influencer')}
        </span>
      </div>
      {tool !== 'OBSERVE' && <span className="text-accent-cyan">{t('viralPage.sim.hud.clickHint')}</span>}
    </div>
  );
};

interface SimulationLoopConfig {
  readonly params: SimulationParams;
  readonly mode: RenderMode;
  readonly paused: boolean;
  readonly still: boolean;
  readonly resetNonce: number;
  readonly onStatsSample: (stats: PopulationStats) => void;
}

function selectTargetClusterOrigin(world: SimulationWorld, tool: InteractionTool): Point {
  const match = world.agents.find((agent) =>
    tool === 'CURE'
      ? agent.state === 'INFECTED' || agent.state === 'INCUBATING'
      : agent.state === 'SUSCEPTIBLE',
  );
  return match ? { x: match.x, y: match.y } : { x: world.width / 2, y: world.height / 2 };
}

function useSimulationCanvas(config: SimulationLoopConfig) {
  const { params, mode, paused, still, resetNonce, onStatsSample } = config;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<SimulationWorld | null>(null);
  const inViewportRef = useRef(true);
  const liveRef = useRef({
    params,
    mode,
    paused,
    still,
    onStatsSample,
    appearance: document.documentElement.dataset.appearance === 'light' ? 'light' as const : 'dark' as const,
  });
  const [stats, setStats] = useState<PopulationStats>({
    susceptible: 0, incubating: 0, infected: 0, recovered: 0, total: 0,
  });

  useEffect(() => {
    liveRef.current = { ...liveRef.current, params, mode, paused, still, onStatsSample };
  }, [params, mode, paused, still, onStatsSample]);

  const paintCurrent = useCallback((timeMs = performance.now()) => {
    const ctx = canvasRef.current?.getContext('2d');
    const world = worldRef.current;
    if (!ctx || !world) return;
    renderWorld(ctx, world, {
      mode: liveRef.current.mode,
      timeMs,
      reducedMotion: liveRef.current.still,
      appearance: liveRef.current.appearance,
    });
  }, []);

  useEffect(() => {
    const syncAppearance = () => {
      liveRef.current.appearance = document.documentElement.dataset.appearance === 'light' ? 'light' : 'dark';
      paintCurrent();
    };
    const appearanceObserver = new MutationObserver(syncAppearance);
    appearanceObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-appearance'] });
    syncAppearance();
    return () => appearanceObserver.disconnect();
  }, [paintCurrent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    const syncSize = () => {
      const width = Math.max(container.clientWidth || 640, 280);
      const height = Math.max(container.clientHeight || 460, 320);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!worldRef.current) {
        worldRef.current = createWorld({
          size: { width, height },
          count: width < 640 ? 90 : 145,
          seed: 20261202 + resetNonce * 97,
        });
        for (let i = 0; i < 24; i += 1) stepWorld(worldRef.current, liveRef.current.params);
      } else {
        resizeWorld(worldRef.current, { width, height });
      }
      const nextStats = measureWorld(worldRef.current);
      setStats(nextStats);
      liveRef.current.onStatsSample(nextStats);
      paintCurrent();
    };

    worldRef.current = null;
    syncSize();

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    resizeObserver?.observe(container);

    const visibilityObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            inViewportRef.current = entries[0]?.isIntersecting ?? true;
          })
        : null;
    visibilityObserver?.observe(container);

    const clock = createFixedClock();
    let frameId = 0;
    let lastSample = 0;

    const isStageVisible = (): boolean => inViewportRef.current && !document.hidden;

    const advanceFrame = (world: SimulationWorld, timeMs: number) => {
      const live = liveRef.current;
      const steps = consumeFixedSteps(clock, { nowMs: timeMs, paused: live.paused });
      for (let i = 0; i < steps; i += 1) {
        stepWorld(world, live.params);
      }
      paintCurrent(timeMs);
      if (timeMs - lastSample <= 450) return;
      const nextStats = measureWorld(world);
      setStats(nextStats);
      if (!live.paused) live.onStatsSample(nextStats);
      lastSample = timeMs;
    };

    const tick = (timeMs: number) => {
      const world = worldRef.current;
      if (!world || !isStageVisible()) {
        resetFixedClock(clock);
      } else {
        advanceFrame(world, timeMs);
      }
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
    };
  }, [paintCurrent, resetNonce]);

  const stepTen = () => {
    const world = worldRef.current;
    if (!world) return;
    for (let i = 0; i < 10; i += 1) stepWorld(world, liveRef.current.params);
    const nextStats = measureWorld(world);
    setStats(nextStats);
    liveRef.current.onStatsSample(nextStats);
    paintCurrent();
  };

  const interactAt = (origin: Point, activeTool: InteractionTool) => {
    const world = worldRef.current;
    if (!world || activeTool === 'OBSERVE') return;
    applyTool(world, { origin, tool: activeTool });
    const nextStats = measureWorld(world);
    setStats(nextStats);
    liveRef.current.onStatsSample(nextStats);
    paintCurrent();
  };

  const applyToolToCluster = (activeTool: InteractionTool) => {
    const world = worldRef.current;
    if (!world || activeTool === 'OBSERVE') return;
    interactAt(selectTargetClusterOrigin(world, activeTool), activeTool);
  };

  return { canvasRef, containerRef, stats, stepTen, interactAt, applyToolToCluster };
}

export const SimulationStage: React.FC<SimulationStageProps> = ({
  params,
  mode,
  tool,
  paused,
  resetNonce,
  onModeChange,
  onToolChange,
  onTogglePause,
  onStatsSample,
}) => {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const { canvasRef, containerRef, stats, stepTen, interactAt, applyToolToCluster } = useSimulationCanvas({
    params, mode, paused, still, resetNonce, onStatsSample,
  });

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || tool === 'OBSERVE') return;
    const rect = canvas.getBoundingClientRect();
    interactAt({ x: event.clientX - rect.left, y: event.clientY - rect.top }, tool);
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        className="relative min-h-[420px] flex-1 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl lg:min-h-[560px]"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('viralPage.sim.canvasLabel')}
          onClick={handleCanvasClick}
          className={`block h-full w-full ${tool !== 'OBSERVE' ? 'cursor-crosshair' : 'cursor-default'}`}
        />
        <StageHud stats={stats} mode={mode} tool={tool} reducedMotion={still} />
        <StageDock
          paused={paused}
          mode={mode}
          tool={tool}
          onTogglePause={onTogglePause}
          onStep={stepTen}
          onModeChange={onModeChange}
          onToolChange={onToolChange}
          onApplyToolCluster={() => applyToolToCluster(tool)}
        />
      </div>

      <StageLegend tool={tool} />
    </div>
  );
};
