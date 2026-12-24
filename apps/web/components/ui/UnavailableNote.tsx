import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PROVIDER_NAMES } from '../../config/providerNames';
import { planForTask } from '../../services/hybrid/executionAccess';
import type { HybridTaskId } from '../../services/hybrid/types';
import type { AppSettings } from '../../types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setActiveTab } from '../../store/slices/settingsSlice';

/**
 * Why something is locked: the chosen provider cannot do it, or the mode does not allow it. Nothing is switched for the user.
 * `textOnly` is for places with unsaved work, where a link would leave the page.
 */
export const UnavailableNote: React.FC<{ task: HybridTaskId; textOnly?: boolean }> = ({ task, textOnly }) => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { aiProvider, hybridExecutionMode }: AppSettings = useAppSelector((state) => state.settings.config);
  const geminiCould = aiProvider !== 'gemini' && planForTask(task, { provider: 'gemini', hybridExecutionMode }).primary === 'provider';
  const reason = t(geminiCould ? 'services.routing.geminiOnly' : 'services.routing.policyUnavailable', { provider: PROVIDER_NAMES[aiProvider] });
  if (textOnly) return reason;
  if (!geminiCould) return <p className="text-sm text-slate-400">{reason}</p>;
  return (
    <p className="text-sm text-slate-400">
      {reason}{' '}
      <Link to="/settings" onClick={() => dispatch(setActiveTab('INTELLIGENCE'))} className="text-accent-cyan underline underline-offset-4">
        {t('services.routing.chooseProvider')}
      </Link>
    </p>
  );
};
