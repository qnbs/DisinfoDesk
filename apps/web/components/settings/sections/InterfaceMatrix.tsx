import React from 'react';
import {
  Palette, Volume2, VolumeX, Layout, Eye, Grid,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle } from '../SettingsPrimitives';
import { AccentColor } from '../../../types';

export const InterfaceMatrix: React.FC = () => {
  const { settings, handleUpdate, handleSetLanguage, language } = useSettingsPage();
  const { t } = useTranslation();
  const colors: AccentColor[] = ['cyan', 'purple', 'green', 'amber', 'red'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6">
        <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
          <Palette size={14} className="text-accent-purple" /> {t('settings.interface.visualSignature')}
        </h4>
        <div className="flex gap-4">
          {colors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleUpdate('accentColor', c)}
              aria-label={`${t('settings.interface.accentColor')}: ${c}`}
              aria-pressed={settings.accentColor === c}
              className={`
                w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all hover:scale-110
                ${settings.accentColor === c ? 'border-white shadow-[0_0_15px_currentColor]' : 'border-transparent opacity-50 hover:opacity-100'}
              `}
              style={{
                backgroundColor: `var(--color-${c}-500)`,
                color: `var(--color-${c}-500)`,
              }}
            >
              {settings.accentColor === c && (
                <div className="w-3 h-3 bg-white rounded-full" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ControlToggle
          label={t('settings.labels.sound')}
          description={t('settings.labels.soundDesc')}
          checked={settings.soundEnabled}
          onChange={(v) => handleUpdate('soundEnabled', v)}
          icon={settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.motion')}
          description={t('settings.labels.motionDesc')}
          checked={settings.reducedMotion}
          onChange={(v) => handleUpdate('reducedMotion', v)}
          icon={<Layout size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.contrast')}
          description={t('settings.labels.contrastDesc')}
          checked={settings.highContrast}
          onChange={(v) => handleUpdate('highContrast', v)}
          icon={<Eye size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.compactMode')}
          description={t('settings.labels.compactModeDesc')}
          checked={settings.compactMode}
          onChange={(v) => handleUpdate('compactMode', v)}
          icon={<Grid size={18} />}
        />
        <ControlToggle
          label={t('settings.labels.showTutorialHints')}
          description={t('settings.labels.showTutorialHintsDesc')}
          checked={settings.showTutorialHints}
          onChange={(v) => handleUpdate('showTutorialHints', v)}
          icon={<Eye size={18} />}
        />

        <div className="flex flex-col justify-center p-4 rounded-xl border bg-slate-950/30 border-slate-800">
          <div className="flex items-center gap-2 mb-3 text-slate-400 font-bold text-xs uppercase tracking-wide">
            <Grid size={16} /> {t('settings.labels.uiDensity')}
          </div>
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
            {(['comfortable', 'compact'] as const).map((d) => (
              <button
                key={d}
                onClick={() => handleUpdate('uiDensity', d)}
                className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all ${settings.uiDensity === d ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {d === 'comfortable'
                  ? t('settings.labels.densityComfortable')
                  : t('settings.labels.densityCompact')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800">
        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">
          {t('settings.labels.localization')}
        </h4>
        <div className="flex gap-4">
          <button
            onClick={() => handleSetLanguage('de')}
            className={`flex-1 p-4 border rounded-xl flex items-center justify-between transition-all ${language === 'de' ? 'bg-accent-cyan/10 border-accent-cyan text-white' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🇩🇪</span>{' '}
              <span className="font-mono font-bold text-sm">
                {t('settings.labels.languageGerman')}
              </span>
            </div>
            {language === 'de' && (
              <div className="w-2 h-2 rounded-full bg-accent-cyan shadow-[0_0_8px_cyan]" />
            )}
          </button>
          <button
            onClick={() => handleSetLanguage('en')}
            className={`flex-1 p-4 border rounded-xl flex items-center justify-between transition-all ${language === 'en' ? 'bg-accent-cyan/10 border-accent-cyan text-white' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🇺🇸</span>{' '}
              <span className="font-mono font-bold text-sm">
                {t('settings.labels.languageEnglish')}
              </span>
            </div>
            {language === 'en' && (
              <div className="w-2 h-2 rounded-full bg-accent-cyan shadow-[0_0_8px_cyan]" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
