import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { finishOpenRouterSignIn, startOpenRouterSignIn } from '../../services/aiProviderService';
import { canSignIn, takeSignInReturn } from '../../services/openRouter/signIn';
import { Button } from '../ui/Common';

type State = 'idle' | 'working' | 'done' | 'foreign' | 'failed';

/** A key from OpenRouter without copying it. Only in the browser; the desktop app takes a key by hand. */
export const OpenRouterSignIn: React.FC<{ onSignedIn: () => void }> = ({ onSignedIn }) => {
  const { t } = useTranslation();
  const [state, setState] = useState<State>('idle');
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const answer = takeSignInReturn();
    if (!answer) return;
    // The way back ends here and not at the top of the page.
    status.current?.scrollIntoView({ block: 'center' });
    status.current?.focus({ preventScroll: true });
    if (answer === 'foreign') {
      setState('foreign');
      return;
    }
    setState('working');
    finishOpenRouterSignIn(answer).then(() => {
      setState('done');
      onSignedIn();
    }, () => setState('failed'));
  }, [onSignedIn]);

  const start = () => {
    setState('working');
    startOpenRouterSignIn().catch(() => setState('failed'));
  };

  if (!canSignIn()) return null;
  return (
    <div className="mb-4 space-y-2 text-xs leading-relaxed text-slate-300">
      <Button size="sm" variant="secondary" disabled={state === 'working'} onClick={start}>{t('settings.openRouter.signIn.start')}</Button>
      <p>{t('settings.openRouter.signIn.hint')}</p>
      <p ref={status} role="status" tabIndex={-1} className="text-slate-100 outline-none">
        {state !== 'idle' && t(`settings.openRouter.signIn.${state}`)}
      </p>
      <p className="text-slate-400">{t('settings.openRouter.signIn.or')}</p>
    </div>
  );
};
