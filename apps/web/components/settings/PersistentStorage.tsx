import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { requestPersistentStorage, storageState, type StorageState } from '../../services/persistentStorage';
import { Button } from '../ui/Common';

/** Says whether the browser may delete the stored data, and lets the user ask it not to. */
export const PersistentStorage: React.FC = () => {
  const { t } = useTranslation();
  const [state, setState] = useState<StorageState | null>(null);
  const [isRefused, setIsRefused] = useState(false);
  const answerRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let current = true;
    void storageState().then((found) => { if (current) setState(found); });
    return () => void (current = false);
  }, []);

  const ask = async () => {
    const answer = await requestPersistentStorage();
    setState(answer);
    setIsRefused(answer !== 'persistent');
    answerRef.current?.focus(); // The button is gone after a yes.
  };

  if (!state) return null;
  return (
    <section aria-labelledby="persistent-storage" className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
      <h3 id="persistent-storage" className="text-sm font-semibold text-white">{t('settings.storage.title')}</h3>
      <p ref={answerRef} tabIndex={-1} role="status" className="outline-none text-sm leading-relaxed text-slate-300">{t(`settings.storage.${isRefused ? 'refused' : state}`)}</p>
      {state === 'temporary' && <Button onClick={ask} variant="secondary">{t('settings.storage.ask')}</Button>}
    </section>
  );
};
