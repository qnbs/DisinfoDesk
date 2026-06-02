import React from 'react';
import {
  Terminal, Layout, Activity, HardDrive, AlertOctagon, Zap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle } from '../SettingsPrimitives';

export const AdvancedTools: React.FC = () => {
  const { settings, handleUpdate } = useSettingsPage();
  const { t } = useTranslation();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6">
        <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
          <Terminal size={14} className="text-pink-400" /> Developer Tools
        </h4>
        <div className="space-y-4">
          <ControlToggle
            label={t('settings.labels.keyboardShortcuts')}
            description={t('settings.labels.keyboardShortcutsDesc')}
            checked={settings.keyboardShortcuts}
            onChange={(v) => handleUpdate('keyboardShortcuts', v)}
            icon={<Layout size={18} />}
          />
          <ControlToggle
            label={t('settings.labels.debugMode')}
            description={t('settings.labels.debugModeDesc')}
            checked={settings.debugMode}
            onChange={(v) => handleUpdate('debugMode', v)}
            icon={<Terminal size={18} />}
          />
          <ControlToggle
            label={t('settings.labels.verboseLogging')}
            description={t('settings.labels.verboseLoggingDesc')}
            checked={settings.verboseLogging}
            onChange={(v) => handleUpdate('verboseLogging', v)}
            icon={<Activity size={18} />}
          />
        </div>
      </div>

      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6">
        <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
          <Activity size={14} className="text-green-400" /> Monitoring
        </h4>
        <div className="space-y-4">
          <ControlToggle
            label={t('settings.labels.networkMonitor')}
            description={t('settings.labels.networkMonitorDesc')}
            checked={settings.networkMonitor}
            onChange={(v) => handleUpdate('networkMonitor', v)}
            icon={<Activity size={18} />}
          />
          <ControlToggle
            label={t('settings.labels.cacheInspector')}
            description={t('settings.labels.cacheInspectorDesc')}
            checked={settings.cacheInspector}
            onChange={(v) => handleUpdate('cacheInspector', v)}
            icon={<HardDrive size={18} />}
          />
        </div>
      </div>

      <div className="bg-gradient-to-br from-pink-950/30 to-slate-950/30 border border-pink-900/50 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertOctagon size={14} className="text-pink-400" />
          <h4 className="text-xs font-bold text-pink-300 uppercase tracking-widest">
            Experimental
          </h4>
        </div>
        <ControlToggle
          label={t('settings.labels.experimentalFeatures')}
          description={t('settings.labels.experimentalFeaturesDesc')}
          checked={settings.experimentalFeatures}
          onChange={(v) => handleUpdate('experimentalFeatures', v)}
          icon={<Zap size={18} />}
        />
      </div>
    </div>
  );
};
