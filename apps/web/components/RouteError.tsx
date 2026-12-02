import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';

const describe = (error: unknown): string => {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`;
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
};

const stackOf = (error: unknown): string => (error instanceof Error ? (error.stack ?? '') : '');

/** Says that a page failed, and why: without the cause, nobody can report or fix it. */
export const RouteError: React.FC = () => {
  const { t } = useTranslation();
  const error = useRouteError();
  const heading = useRef<HTMLHeadingElement>(null);
  // This page replaces the one that failed; the focus tells keyboard and screen reader users so.
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const stack = stackOf(error);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-slate-200">
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold text-white focus:outline-none">{t('common.routeError.title')}</h1>
      <p className="max-w-prose text-slate-300">{t('common.routeError.text')}</p>
      <pre id="route-error" className="max-w-full overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-700 p-3 text-left text-sm text-slate-300">{describe(error)}</pre>
      {stack && (
        <details className="w-full max-w-prose text-left text-sm text-slate-300">
          <summary className="cursor-pointer">{t('common.routeError.details')}</summary>
          <pre id="route-error-stack" className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-700 p-3">{stack}</pre>
        </details>
      )}
      <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-lg bg-accent-cyan px-6 font-semibold text-slate-950">
        {t('common.routeError.reload')}
      </button>
    </main>
  );
};
