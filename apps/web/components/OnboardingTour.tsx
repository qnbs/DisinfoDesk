import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { PRIVACY_POLICY_VERSION } from '../constants';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { completeOnboarding, updateSetting } from '../store/slices/settingsSlice';
import type { Language } from '../types';
import { PrivacySections } from './PrivacySections';

const LANGUAGES: readonly Language[] = ['de', 'en'];
const STEPS = ['language', 'age', 'privacy'] as const;
type Step = (typeof STEPS)[number];

const PRIMARY = 'min-h-11 rounded-lg bg-accent-cyan px-6 font-semibold text-slate-950 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40';
const SECONDARY = 'min-h-11 rounded-lg px-4 text-slate-300 hover:text-white';

const LanguageChoice: React.FC = () => {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();

  return (
    <div className="grid grid-cols-2 gap-3">
      {LANGUAGES.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={language === option}
          onClick={() => setLanguage(option)}
          className={`min-h-11 rounded-lg border px-4 font-medium ${language === option ? 'border-accent-cyan bg-accent-cyan/10 text-white' : 'border-slate-700 text-slate-300 hover:border-slate-500'}`}
        >
          {t(`onboarding.language.${option}`)}
        </button>
      ))}
    </div>
  );
};

const PrivacySummary: React.FC = () => {
  const { t } = useTranslation();
  const points = Object.keys(t('onboarding.privacy.points', { returnObjects: true }) as object);

  return (
    <>
      <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
        {points.map((point) => <li key={point}>{t(`onboarding.privacy.points.${point}`)}</li>)}
      </ul>
      <details className="rounded-lg border border-slate-700 p-4">
        <summary className="cursor-pointer text-sm font-medium text-slate-200">{t('onboarding.privacy.read')}</summary>
        <div className="mt-4"><PrivacySections /></div>
      </details>
    </>
  );
};

const Agreement: React.FC<{ text: string; checked: boolean; onChange: (checked: boolean) => void }> = ({ text, checked, onChange }) => (
  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-slate-700 p-3 text-sm text-slate-200 hover:border-slate-500">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-cyan-500" />
    {text}
  </label>
);

interface StepButtonsProps {
  step: Step;
  disabled: boolean;
  onBack: (step: Step) => void;
  onNext: () => void;
}

const StepButtons: React.FC<StepButtonsProps> = ({ step, disabled, onBack, onNext }) => {
  const { t } = useTranslation();
  const previous = STEPS[STEPS.indexOf(step) - 1];
  return (
    <div className="flex justify-end gap-3 border-t border-slate-700 p-4">
      {previous && <button type="button" onClick={() => onBack(previous)} className={SECONDARY}>{t('onboarding.back')}</button>}
      <button type="button" onClick={onNext} disabled={disabled} className={PRIMARY}>
        {t(step === 'privacy' ? 'onboarding.start' : 'onboarding.next')}
      </button>
    </div>
  );
};

/** Everything next to the dialog can neither be reached with the keyboard nor be read out while it is open. */
function useInertSiblings(dialog: React.RefObject<HTMLElement | null>, isOpen: boolean) {
  useEffect(() => {
    const siblings = [...(dialog.current?.parentElement?.children ?? [])].filter((element) => element !== dialog.current && !element.hasAttribute('inert'));
    for (const element of siblings) element.setAttribute('inert', '');
    return () => siblings.forEach((element) => element.removeAttribute('inert'));
  }, [dialog, isOpen]);
}

/** Language, age and privacy. Everything else is hidden by `ConsentGuard` until both are given. */
export const OnboardingTour: React.FC = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { hasSeenOnboarding, hasAgeConsent } = useAppSelector((state) => state.settings.config);
  // After a change of the notice, only what is missing is asked again.
  const [step, setStep] = useState<Step>(hasAgeConsent ? 'privacy' : 'language');
  const [agreed, setAgreed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  useInertSiblings(overlay, !hasSeenOnboarding);

  // The dialog can also open later, when the notice has changed.
  useEffect(() => {
    heading.current?.focus();
  }, [step, hasSeenOnboarding]);
  if (hasSeenOnboarding) return null;

  const needsAgreement = step !== 'language';
  const go = (next: Step) => {
    setAgreed(false);
    setStep(next);
  };
  const confirm: Record<Step, () => void> = {
    language: () => go('age'),
    age: () => {
      dispatch(updateSetting({ key: 'hasAgeConsent', value: true }));
      go('privacy');
    },
    privacy: () => {
      dispatch(updateSetting({ key: 'hasAcceptedPrivacy', value: true }));
      dispatch(updateSetting({ key: 'acceptedPrivacyVersion', value: PRIVACY_POLICY_VERSION }));
      dispatch(completeOnboarding());
    },
  };

  return (
    <div ref={overlay} className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="onboarding-title" className="flex max-h-full w-full max-w-xl flex-col rounded-xl border border-slate-700 bg-slate-900">
        <div className="space-y-5 overflow-y-auto p-6 md:p-8">
          <p className="text-sm text-slate-400">{t('onboarding.progress', { current: STEPS.indexOf(step) + 1, total: STEPS.length })}</p>
          <h2 id="onboarding-title" ref={heading} tabIndex={-1} className="text-2xl font-semibold text-white outline-none">
            {t(`onboarding.${step}.title`)}
          </h2>
          <p className="leading-relaxed text-slate-300">{t(`onboarding.${step}.text`)}</p>
          {step === 'language' && <LanguageChoice />}
          {step === 'privacy' && <PrivacySummary />}
          {needsAgreement && (
            <Agreement text={t(step === 'age' ? 'onboarding.age.confirm' : 'onboarding.privacy.accept')} checked={agreed} onChange={setAgreed} />
          )}
        </div>
        <StepButtons step={step} disabled={needsAgreement && !agreed} onBack={go} onNext={confirm[step]} />
      </div>
    </div>
  );
};
