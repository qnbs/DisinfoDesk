import React from 'react';
import { Activity, BarChart3, Layers, Lock, Users, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SimulationParams } from '../../types';
import { Button, Card } from '../ui/Common';

const LazyTelemetryChart = React.lazy(() => import('../LazyTelemetryChart'));

export type ScenarioId = 'ECHO' | 'BOTS' | 'ORGANIC' | 'LOCKDOWN';

export interface TelemetryPoint {
  readonly time: number;
  readonly infected: number;
  readonly incubating: number;
  readonly recovered: number;
}

interface ParamMeta {
  readonly key: keyof SimulationParams;
  readonly labelKey: string;
  readonly barClass: string;
}

const PARAM_LIST: readonly ParamMeta[] = [
  { key: 'emotionalPayload', labelKey: 'viralPage.sim.params.emotional', barClass: 'bg-red-400' },
  { key: 'novelty', labelKey: 'viralPage.sim.params.novelty', barClass: 'bg-accent-purple' },
  { key: 'visualProof', labelKey: 'viralPage.sim.params.visual', barClass: 'bg-accent-cyan' },
  { key: 'echoChamberDensity', labelKey: 'viralPage.sim.params.echo', barClass: 'bg-amber-400' },
];

export interface SimulationSidebarProps {
  readonly params: SimulationParams;
  readonly rValue: number;
  readonly telemetry: readonly TelemetryPoint[];
  readonly onParamChange: (key: keyof SimulationParams, val: number) => void;
  readonly onScenario: (id: ScenarioId) => void;
}

const ParameterSliders: React.FC<{
  readonly params: SimulationParams;
  readonly onChange: (key: keyof SimulationParams, val: number) => void;
}> = ({ params, onChange }) => {
  const { t } = useTranslation();

  return (
    <Card className="border-slate-800 bg-slate-950/60 p-0">
      <div className="border-b border-slate-800 bg-slate-900/60 px-4 py-3 font-mono text-[11px] font-bold tracking-widest text-slate-300 uppercase">
        {t('viralPage.sim.params.title')}
      </div>
      <div className="space-y-3 p-4">
        {PARAM_LIST.map(({ key, labelKey, barClass }) => {
          const val = params[key];
          const inputId = `sim-param-${key}`;
          return (
            <div key={key} className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="mb-2 flex items-center justify-between gap-2 font-mono text-xs">
                <label htmlFor={inputId} className="font-semibold text-slate-200">
                  {t(labelKey)}
                </label>
                <span className="shrink-0 font-bold text-white">{val}%</span>
              </div>
              <input
                id={inputId}
                type="range"
                min="0"
                max="100"
                value={val}
                aria-valuetext={`${val}%`}
                onChange={(e) => onChange(key, parseInt(e.target.value, 10))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-accent-cyan"
              />
              <div aria-hidden="true" className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full rounded-full transition-all duration-200 ${barClass}`} style={{ width: `${val}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export const SimulationSidebar: React.FC<SimulationSidebarProps> = ({
  params,
  rValue,
  telemetry,
  onParamChange,
  onScenario,
}) => {
  const { t } = useTranslation();
  const statusText = rValue < 1.5 ? 'text-emerald-400' : rValue < 3.5 ? 'text-amber-300' : 'text-red-400';
  const statusBar = rValue < 1.5 ? 'bg-emerald-400' : rValue < 3.5 ? 'bg-amber-400' : 'bg-red-500';
  const projectedReach = Math.min(99999, Math.round(Math.pow(rValue, 5)));

  return (
    <div className="flex flex-col gap-4">
      {/* Model R0 Card */}
      <Card className="relative overflow-hidden border-slate-800 bg-slate-950/80 p-5 shadow-xl">
        <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 text-slate-400 opacity-15">
          <Activity size={52} />
        </div>
        <div className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          {t('viralPage.sim.rValue')}
        </div>
        <div data-testid="r-value-readout" className={`mt-1 font-display text-5xl font-black tracking-tighter ${statusText}`}>
          {rValue.toFixed(2)}
        </div>
        <div className="mt-2 font-mono text-xs text-slate-300">
          <span className="text-accent-cyan">{t('viralPage.sim.projected')}:</span>{' '}
          {projectedReach.toLocaleString()} {t('viralPage.sim.projectedUnit')}
        </div>
        <div aria-hidden="true" className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div className={`h-full rounded-full transition-all duration-300 ${statusBar}`} style={{ width: `${Math.min(100, (rValue / 9) * 100)}%` }} />
        </div>
      </Card>

      {/* Scenario Presets */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3">
        <div className="mb-2.5 px-1 font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          {t('viralPage.sim.scenarios.title')}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <Button variant="secondary" size="sm" onClick={() => onScenario('ECHO')} className="min-w-0 w-full justify-start text-left text-[11px] whitespace-normal leading-snug" icon={<Layers size={13} aria-hidden="true" className="shrink-0" />}>
            {t('viralPage.sim.scenarios.echo')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onScenario('BOTS')} className="min-w-0 w-full justify-start text-left text-[11px] whitespace-normal leading-snug" icon={<Zap size={13} aria-hidden="true" className="shrink-0" />}>
            {t('viralPage.sim.scenarios.bot')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onScenario('ORGANIC')} className="min-w-0 w-full justify-start text-left text-[11px] whitespace-normal leading-snug" icon={<Users size={13} aria-hidden="true" className="shrink-0" />}>
            {t('viralPage.sim.scenarios.organic')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onScenario('LOCKDOWN')} className="min-w-0 w-full justify-start text-left text-[11px] whitespace-normal leading-snug" icon={<Lock size={13} aria-hidden="true" className="shrink-0" />}>
            {t('viralPage.sim.scenarios.lockdown')}
          </Button>
        </div>
      </div>

      {/* Vector Parameters */}
      <ParameterSliders params={params} onChange={onParamChange} />

      {/* Live Population Curve */}
      <Card className="flex h-48 flex-col border-slate-800 bg-slate-950/80 p-0" contentClassName="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
          <span className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-slate-300 uppercase">
            <BarChart3 size={12} aria-hidden="true" className="text-accent-cyan" />
            {t('viralPage.sim.charts.telemetry')}
          </span>
          <div className="flex items-center gap-2 font-mono text-[10px]">
            <span className="text-red-400">{t('viralPage.sim.infected')}</span>
            <span className="text-amber-300">{t('viralPage.sim.incubating')}</span>
            <span className="text-emerald-400">{t('viralPage.sim.recovered')}</span>
          </div>
        </div>
        <div className="min-h-0 w-full flex-1 p-2">
          {telemetry.length > 0 ? (
            <React.Suspense fallback={<div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">{t('viralPage.sim.charts.waiting')}</div>}>
              <LazyTelemetryChart telemetry={telemetry as unknown as Record<string, number>[]} />
            </React.Suspense>
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">
              {t('viralPage.sim.charts.waiting')}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
