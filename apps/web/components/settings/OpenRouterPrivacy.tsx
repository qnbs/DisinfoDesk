import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PRIVACY_LEVELS, privacyLevel, setPrivacyLevel, type PrivacyLevel } from '../../services/openRouter/privacy';
import { cn } from '../ui/Common';

/** Which hosts may receive the inputs. Less protection is only ever chosen here, by the user. */
export const OpenRouterPrivacy: React.FC = () => {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState(privacyLevel);
  const choose = (level: PrivacyLevel) => {
    setPrivacyLevel(level);
    setChosen(level);
  };
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-5 text-sm leading-relaxed text-slate-300">
      <legend className="float-left mb-3 w-full text-sm font-bold text-white">{t('settings.openRouter.privacy.title')}</legend>
      <p className="clear-both">{t('settings.openRouter.privacy.intro')}</p>
      {PRIVACY_LEVELS.map((level) => (
        <label
          key={level}
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-lg border p-3 focus-within:ring-2 focus-within:ring-accent-cyan',
            chosen === level ? 'border-violet-400/60 bg-violet-400/10' : 'border-slate-800 hover:border-slate-600',
          )}
        >
          <input
            type="radio"
            name="openRouterPrivacy"
            value={level}
            checked={chosen === level}
            onChange={() => choose(level)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-violet-400 outline-none"
          />
          <span>
            <span className="block font-bold text-white">{t(`settings.openRouter.privacy.${level}.label`)}</span>
            <span className="block">{t(`settings.openRouter.privacy.${level}.text`)}</span>
          </span>
        </label>
      ))}
      <p role="status" className="text-yellow-200">{chosen === 'any' && t('settings.openRouter.privacy.warning')}</p>
    </fieldset>
  );
};
