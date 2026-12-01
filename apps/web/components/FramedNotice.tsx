import React from 'react';
import { useTranslation } from 'react-i18next';

/** Shown instead of the app inside a foreign page. The only thing to click leaves that page. */
export const FramedNotice: React.FC = () => {
  const { t } = useTranslation();
  return (
    <main role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-slate-200">
      <h1 className="text-xl font-bold">{t('common.framed.title')}</h1>
      <p className="max-w-prose">{t('common.framed.text')}</p>
      <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="min-h-11 rounded-lg bg-accent-cyan px-5 py-3 font-bold text-slate-950">
        {t('common.framed.open')}
      </a>
    </main>
  );
};
