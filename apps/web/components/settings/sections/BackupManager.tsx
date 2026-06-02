import React from 'react';
import { HardDrive, Download } from 'lucide-react';
import { Button } from '../../ui/Common';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle, RangeSlider } from '../SettingsPrimitives';

export const BackupManager: React.FC = () => {
  const { settings, handleUpdate, language } = useSettingsPage();
  const { t } = useTranslation();
  const lastBackup =
    settings.lastBackupTimestamp > 0
      ? new Date(settings.lastBackupTimestamp).toLocaleString(
          language === 'de' ? 'de-DE' : 'en-US',
        )
      : language === 'de'
        ? 'Nie'
        : 'Never';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6">
        <ControlToggle
          label={t('settings.labels.autoBackup')}
          description={t('settings.labels.autoBackupDesc')}
          checked={settings.autoBackup}
          onChange={(v) => handleUpdate('autoBackup', v)}
          icon={<HardDrive size={18} />}
        />
      </div>

      <div
        className={`space-y-6 transition-opacity duration-300 ${settings.autoBackup ? 'opacity-100' : 'opacity-40 pointer-events-none grayscale'}`}
      >
        <RangeSlider
          label={t('settings.labels.backupInterval')}
          value={settings.backupInterval}
          min={6}
          max={168}
          step={6}
          onChange={(v) => handleUpdate('backupInterval', v)}
          format={(v) => `${v}h`}
          color="bg-orange-500"
        />

        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6">
          <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
            <HardDrive size={14} className="text-orange-400" />{' '}
            {t('settings.labels.backupLocation')}
          </h4>
          <p className="text-[10px] text-slate-400 mb-4">
            {t('settings.labels.backupLocationDesc')}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {(['local', 'cloud', 'disabled'] as const).map((location) => (
              <button
                key={location}
                onClick={() => handleUpdate('backupLocation', location)}
                className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all ${
                  settings.backupLocation === location
                    ? 'bg-orange-500/20 border-orange-500 text-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.2)]'
                    : 'bg-slate-900 border-slate-700 text-slate-500 hover:bg-slate-800 hover:border-slate-600'
                }`}
              >
                {t(
                  `settings.labels.backupLocation${location.charAt(0).toUpperCase() + location.slice(1)}`,
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {t('settings.labels.lastBackupTimestamp')}
            </div>
            <div className="text-sm text-white font-mono mt-1">{lastBackup}</div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleUpdate('lastBackupTimestamp', Date.now())}
            icon={<Download size={14} />}
          >
            {language === 'de' ? 'Jetzt sichern' : 'Backup Now'}
          </Button>
        </div>
      </div>
    </div>
  );
};
