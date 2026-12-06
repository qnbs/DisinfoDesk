import React from 'react';
import { Eye, Layout, Monitor, Moon, Sun, Type, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle } from '../SettingsPrimitives';
import { FONT_SIZES } from '../../../types';

const APPEARANCE_OPTIONS = [
  { value: 'dark', icon: Moon },
  { value: 'light', icon: Sun },
  { value: 'system', icon: Monitor },
] as const;

export const InterfaceMatrix: React.FC = () => {
  const { settings, handleUpdate, handleSetLanguage, language } = useSettingsPage();
  const { t } = useTranslation();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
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

        <div className="flex flex-col justify-center p-4 rounded-xl border bg-slate-950/30 border-slate-800">
          <div id="font-size" className="flex items-center gap-2 mb-3 text-slate-400 font-bold text-xs uppercase tracking-wide">
            <Type size={16} aria-hidden="true" /> {t('settings.labels.fontSize')}
          </div>
          <div role="group" aria-labelledby="font-size" className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
            {FONT_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={settings.fontSize === size}
                onClick={() => handleUpdate('fontSize', size)}
                className={`flex-1 min-h-11 text-xs font-bold rounded-md transition-all ${settings.fontSize === size ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
              >
                {t(`settings.labels.fontSizes.${size}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <fieldset className="p-4 rounded-xl border bg-slate-950/30 border-slate-800">
        <legend className="px-1 text-slate-400 font-bold text-xs uppercase tracking-wide">
          {t('settings.labels.appearance')}
        </legend>
        <p id="appearance-description" className="mb-3 text-sm text-slate-400">
          {t('settings.labels.appearanceDesc')}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label={t('settings.labels.appearance')} aria-describedby="appearance-description">
          {APPEARANCE_OPTIONS.map(({ value, icon: Icon }) => {
            const selected = settings.appearancePreference === value;
            return (
              <label
                key={value}
                className={`flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-accent-cyan ${selected ? 'border-accent-cyan bg-accent-cyan/10 text-white' : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'}`}
              >
                <input
                  type="radio"
                  name="appearancePreference"
                  value={value}
                  checked={selected}
                  onChange={() => handleUpdate('appearancePreference', value)}
                  className="accent-accent-cyan"
                />
                <Icon size={16} aria-hidden="true" />
                <span className="font-bold text-sm">{t(`settings.labels.appearances.${value}`)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="pt-4 border-t border-slate-800">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
          {t('settings.labels.localization')}
        </h4>
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <button
            type="button"
            aria-pressed={language === 'de'}
            onClick={() => handleSetLanguage('de')}
            className={`flex-1 p-4 border rounded-xl flex items-center justify-between transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${language === 'de' ? 'bg-accent-cyan/10 border-accent-cyan text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="text-2xl">🇩🇪</span>{' '}
              <span className="font-mono font-bold text-sm">
                {t('settings.labels.languageGerman')}
              </span>
            </div>
            {language === 'de' && (
              <div aria-hidden="true" className="w-2 h-2 rounded-full bg-accent-cyan shadow-[0_0_8px_cyan]" />
            )}
          </button>
          <button
            type="button"
            aria-pressed={language === 'en'}
            onClick={() => handleSetLanguage('en')}
            className={`flex-1 p-4 border rounded-xl flex items-center justify-between transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${language === 'en' ? 'bg-accent-cyan/10 border-accent-cyan text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="text-2xl">🇺🇸</span>{' '}
              <span className="font-mono font-bold text-sm">
                {t('settings.labels.languageEnglish')}
              </span>
            </div>
            {language === 'en' && (
              <div aria-hidden="true" className="w-2 h-2 rounded-full bg-accent-cyan shadow-[0_0_8px_cyan]" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
