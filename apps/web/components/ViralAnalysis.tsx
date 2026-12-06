import React, { useCallback, useState } from 'react';
import { Activity, Info, Redo, RefreshCw, Undo } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HistoryActions } from '../store/undoable';
import type { SimulationParams } from '../types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { resetParams, setParams } from '../store/slices/simulationSlice';
import { Button, PageFrame, PageHeader } from './ui/Common';
import { useReducedMotion } from './ui/useReducedMotion';
import type { InteractionTool, PopulationStats, RenderMode } from './virality/seirEngine';
import { SimulationSidebar, type ScenarioId, type TelemetryPoint } from './virality/SimulationSidebar';
import { SimulationStage } from './virality/SimulationStage';

const SCENARIOS: Record<ScenarioId, SimulationParams> = {
  ECHO: { emotionalPayload: 80, novelty: 20, visualProof: 30, echoChamberDensity: 95 },
  BOTS: { emotionalPayload: 90, novelty: 90, visualProof: 10, echoChamberDensity: 10 },
  ORGANIC: { emotionalPayload: 40, novelty: 60, visualProof: 60, echoChamberDensity: 30 },
  LOCKDOWN: { emotionalPayload: 10, novelty: 10, visualProof: 90, echoChamberDensity: 5 },
};

/**
 * Interactive SEIR Virality Simulator (#379).
 * Uses a single DPR-scaled canvas engine (seirEngine.ts) so slider updates, mode switches,
 * pause/step, and reset remain responsive across desktop, mobile, and reduced-motion setups.
 */
export const ViralAnalysis: React.FC = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const reducedMotion = useReducedMotion();

  const params = useAppSelector((state) => state.simulation.present.params);
  const rValue = useAppSelector((state) => state.simulation.present.rValue);
  const canUndo = useAppSelector((state) => state.simulation.past.length > 0);
  const canRedo = useAppSelector((state) => state.simulation.future.length > 0);

  const [renderMode, setRenderMode] = useState<RenderMode>('NETWORK');
  const [activeTool, setActiveTool] = useState<InteractionTool>('OBSERVE');
  const [isPaused, setIsPaused] = useState<boolean>(reducedMotion);
  const [resetNonce, setResetNonce] = useState(0);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([]);

  // Pause a running simulation as soon as reduced motion becomes active (system or app setting).
  const [lastReducedMotion, setLastReducedMotion] = useState(reducedMotion);
  if (reducedMotion !== lastReducedMotion) {
    setLastReducedMotion(reducedMotion);
    if (reducedMotion) setIsPaused(true);
  }

  const handleParamChange = useCallback(
    (key: keyof SimulationParams, val: number) => {
      dispatch(setParams({ ...params, [key]: val }));
    },
    [dispatch, params],
  );

  const applyScenario = useCallback(
    (id: ScenarioId) => {
      dispatch(setParams(SCENARIOS[id]));
    },
    [dispatch],
  );

  const handleReset = useCallback(() => {
    dispatch(resetParams());
    setTelemetry([]);
    setResetNonce((n) => n + 1);
  }, [dispatch]);

  const handleStatsSample = useCallback((sample: PopulationStats) => {
    setTelemetry((prev) => {
      const next: TelemetryPoint[] = [
        ...prev,
        { time: Date.now(), infected: sample.infected, incubating: sample.incubating, recovered: sample.recovered },
      ];
      return next.length > 50 ? next.slice(next.length - 50) : next;
    });
  }, []);

  return (
    <PageFrame>
      <PageHeader
        title={t('viralPage.title')}
        subtitle={t('viralPage.subtitle')}
        icon={Activity}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dispatch(HistoryActions.undo())}
              disabled={!canUndo}
              aria-label={t('viralPage.sim.actions.undo')}
              icon={<Undo size={15} aria-hidden="true" />}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dispatch(HistoryActions.redo())}
              disabled={!canRedo}
              aria-label={t('viralPage.sim.actions.redo')}
              icon={<Redo size={15} aria-hidden="true" />}
            />
            <Button variant="secondary" size="sm" onClick={handleReset} icon={<RefreshCw size={15} aria-hidden="true" />}>
              {t('common.reset')}
            </Button>
          </div>
        }
      />

      <p
        role="note"
        className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-sm leading-relaxed text-slate-200 backdrop-blur-sm"
      >
        <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-300" />
        <span>{t('viralPage.modelNotice')}</span>
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:order-last lg:col-span-8">
          <SimulationStage
            params={params}
            mode={renderMode}
            tool={activeTool}
            paused={isPaused}
            resetNonce={resetNonce}
            onModeChange={setRenderMode}
            onToolChange={setActiveTool}
            onTogglePause={() => setIsPaused((prev) => !prev)}
            onStatsSample={handleStatsSample}
          />
        </div>

        <div className="min-w-0 lg:order-first lg:col-span-4">
          <SimulationSidebar
            params={params}
            rValue={rValue}
            telemetry={telemetry}
            onParamChange={handleParamChange}
            onScenario={applyScenario}
          />
        </div>
      </div>
    </PageFrame>
  );
};

export default ViralAnalysis;