import React from 'react';
import { BookOpen, Key } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PROVIDER_NAMES } from '../../config/providerNames';
import { useAppDispatch } from '../../store/hooks';
import { setActiveTab } from '../../store/slices/settingsSlice';
import type { AIProvider } from '../../types';
import { Button } from './Common';

interface NoKeyNoticeProps {
  provider: AIProvider;
  /** Runs this one request with the rules of the app. Left out where there are none. */
  onWithoutAI?: () => void;
}

/** Said before a request that would fail. The settings stay as they are, whatever the user chooses. */
export const NoKeyNotice: React.FC<NoKeyNoticeProps> = ({ provider, onWithoutAI }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const setUpKey = () => {
    dispatch(setActiveTab('PRIVACY'));
    void navigate('/settings', { state: { keyFor: provider } });
  };

  // The notice goes away with its button, so the focus moves to the part of the page that shows the result.
  const goOnWithoutAI = (event: React.MouseEvent<HTMLElement>) => {
    event.currentTarget.closest<HTMLElement>('[data-focus-home]')?.focus({ preventScroll: true });
    onWithoutAI?.();
  };

  return (
    <div role="status" className="animate-fade-in space-y-4 rounded-xl border border-accent-cyan/30 bg-slate-900/60 p-5 text-left">
      <h3 className="font-semibold text-white">{t('services.noKey.title')}</h3>
      <p className="max-w-prose text-sm text-slate-300">{t('services.noKey.needsKey', { provider: PROVIDER_NAMES[provider] })}</p>
      {onWithoutAI && <p className="max-w-prose text-sm text-slate-300">{t('services.noKey.rules')}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        {onWithoutAI && (
          <Button variant="secondary" onClick={goOnWithoutAI} icon={<BookOpen size={16} aria-hidden="true" />}>{t('services.noKey.withoutAI')}</Button>
        )}
        <Button variant="secondary" onClick={setUpKey} icon={<Key size={16} aria-hidden="true" />}>{t('services.noKey.setUp')}</Button>
      </div>
    </div>
  );
};
