import React from 'react';
import { Zap, Smartphone, HardDrive, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle, RangeSlider } from '../SettingsPrimitives';

export const PerformanceControls: React.FC = () => {
  const { settings, handleUpdate } = useSettingsPage();
  const { t } = useTranslation();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6">
        <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
          <Zap size={14} className="text-yellow-400" /> {t('settings.labels.cacheStrategy')}
        </h4>
        <p className="text-[10px] text-slate-400 mb-4">{t('settings.labels.cacheStrategyDesc')}</p>
        <div className="grid grid-cols-3 gap-3">
          {(['aggressive', 'balanced', 'minimal'] as const).map((strategy) => (
            <button
              key={strategy}
              onClick={() => handleUpdate('cacheStrategy', strategy)}
              className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all ${
                settings.cacheStrategy === strategy
                  ? 'bg-yellow-500/20 border-yellow-500 text-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.2)]'
                  : 'bg-slate-900 border-slate-700 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
              }`}
            >
              {t(
                `settings.labels.cacheStrategy${strategy.charAt(0).toUpperCase() + strategy.slice(1)}`,
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ControlToggle
          label={t('settings.labels.prefetchEnabled')}
          description={t('settings.labels.prefetchEnabledDesc')}
          checked={settings.prefetchEnabled}
          onChange={(v) => handleUpdate('prefetchEnabled', v)}
          icon={<Zap size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.dataSaverMode')}
          description={t('settings.labels.dataSaverModeDesc')}
          checked={settings.dataSaverMode}
          onChange={(v) => handleUpdate('dataSaverMode', v)}
          icon={<Smartphone size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.offlineFirst')}
          description={t('settings.labels.offlineFirstDesc')}
          checked={settings.offlineFirst}
          onChange={(v) => handleUpdate('offlineFirst', v)}
          icon={<HardDrive size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.autoClearCache')}
          description={t('settings.labels.autoClearCacheDesc')}
          checked={settings.autoClearCache}
          onChange={(v) => handleUpdate('autoClearCache', v)}
          icon={<Trash2 size={18} />}
        />
      </div>

      <RangeSlider
        label={t('settings.labels.maxCacheSize')}
        value={settings.maxCacheSize}
        min={10}
        max={500}
        step={10}
        onChange={(v) => handleUpdate('maxCacheSize', v)}
        format={(v) => `${v} MB`}
        color="bg-yellow-500"
      />
    </div>
  );
};
