import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PROVIDER_NAMES } from '../../config/providerNames';
import { planForTask } from '../../services/hybrid/executionAccess';
import type { HybridTaskId } from '../../services/hybrid/types';
import type { AIProvider, AppSettings } from '../../types';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setActiveTab } from '../../store/slices/settingsSlice';

/** Every function that some provider cannot do is possible with one of these. */
const CLOUD: readonly AIProvider[] = ['gemini', 'openrouter'];

/**
 * Why something is locked: the chosen provider cannot do it, or the mode does not allow it. Nothing is switched for the user.
 * `textOnly` is for places with unsaved work, where a link would leave the page.
 */
export const UnavailableNote: React.FC<{ task: HybridTaskId; textOnly?: boolean }> = ({ task, textOnly }) => {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const { aiProvider, hybridExecutionMode }: AppSettings = useAppSelector((state) => state.settings.config);
  const others = CLOUD.filter((provider) => provider !== aiProvider && planForTask(task, { provider, hybridExecutionMode }).primary === 'provider');
  const names = new Intl.ListFormat(i18n.language, { type: 'disjunction' }).format(others.map((provider) => PROVIDER_NAMES[provider]));
  const reason = t(others.length ? 'services.routing.onlyWith' : 'services.routing.policyUnavailable', { provider: PROVIDER_NAMES[aiProvider], others: names });
  if (textOnly) return reason;
  if (!others.length) return <p className="text-sm text-slate-400">{reason}</p>;
  return (
    <p className="text-sm text-slate-400">
      {reason}{' '}
      <Link to="/settings" onClick={() => dispatch(setActiveTab('INTELLIGENCE'))} className="text-accent-cyan underline underline-offset-4">
        {t('services.routing.chooseProvider')}
      </Link>
    </p>
  );
};
