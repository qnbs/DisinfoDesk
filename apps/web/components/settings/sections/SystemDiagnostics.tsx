import React, { lazy } from 'react';
import { Activity } from 'lucide-react';
import { ChartSuspense } from '../../charts/ChartSuspense';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';

const LazySettingsTelemetryChart = lazy(
  () => import('../../charts/LazySettingsTelemetryChart'),
);

export const SystemDiagnostics: React.FC = () => {
  const { systemMetrics } = useSettingsPage();
  const { t } = useTranslation();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 h-64 flex flex-col">
        <div className="flex justify-between items-center mb-4 px-2">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Activity size={14} className="text-green-500 animate-pulse" />{' '}
            {t('settings.labels.liveTelemetry')}
          </h4>
          <div className="flex gap-2">
            <span className="text-[9px] font-mono text-blue-400">CPU</span>
            <span className="text-[9px] font-mono text-purple-400">MEM</span>
          </div>
        </div>
        <div className="flex-1 w-full">
          <ChartSuspense minHeight={200}>
            <LazySettingsTelemetryChart data={systemMetrics} />
          </ChartSuspense>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs font-mono">
        <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex justify-between">
          <span className="text-slate-500">{t('settings.labels.kernel')}</span>
          <span className="text-white">v2.7.0</span>
        </div>
        <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex justify-between">
          <span className="text-slate-500">{t('settings.labels.react')}</span>
          <span className="text-blue-400">v19.2.0</span>
        </div>
        <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex justify-between">
          <span className="text-slate-500">{t('settings.labels.geminiSdk')}</span>
          <span className="text-purple-400">v1.30.0</span>
        </div>
        <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex justify-between">
          <span className="text-slate-500">{t('settings.labels.uptime')}</span>
          <span className="text-green-400">99.9%</span>
        </div>
      </div>
    </div>
  );
};
