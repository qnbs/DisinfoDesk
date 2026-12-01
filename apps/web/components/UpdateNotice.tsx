import React, { useState, useSyncExternalStore } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { appUpdate, type UpdateState } from '../services/appUpdate';

const BUTTON = 'min-h-11 rounded-lg px-4 text-sm font-bold';

/** Offers a new version. Nothing is reloaded until somebody agrees. */
export const UpdateNotice: React.FC = () => {
  const { t } = useTranslation();
  const state = useSyncExternalStore(appUpdate.subscribe, appUpdate.getState);
  const [postponed, setPostponed] = useState<UpdateState>('none');

  return (
    <div role="status" className="print:hidden">
      {state !== 'none' && state !== postponed && (
        <div className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-xl border border-accent-cyan/40 bg-slate-900 p-4 text-slate-200 shadow-2xl md:bottom-6">
          <RefreshCw size={18} className="shrink-0 text-accent-cyan" aria-hidden="true" />
          <p className="min-w-48 flex-1 text-sm">{t(`common.update.${state}`)}</p>
          <button type="button" onClick={() => setPostponed(state)} className={`${BUTTON} text-slate-300 hover:text-white`}>
            {t('common.update.later')}
          </button>
          <button type="button" onClick={appUpdate.apply} className={`${BUTTON} bg-accent-cyan text-slate-950 hover:brightness-110`}>
            {t('common.update.apply')}
          </button>
        </div>
      )}
    </div>
  );
};
