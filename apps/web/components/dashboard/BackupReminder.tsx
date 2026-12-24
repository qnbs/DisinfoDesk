import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { backupDue, downloadExport, pauseReminder, type BackupState } from '../../services/backupReminder';
import { toLocaleTag } from '../../utils/localizedContent';
import { Button } from '../ui/Common';

type Answer = 'saved' | 'later' | 'failed';

/** One quiet line below the saved analyses. It opens nothing and stays away for 30 days after an answer. */
export const BackupReminder: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<BackupState | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const answerRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let current = true;
    backupDue().then((due) => { if (current) setState(due); }).catch(() => undefined); // No reminder without a readable storage.
    return () => void (current = false);
  }, []);
  useEffect(() => {
    if (answer) answerRef.current?.focus(); // The buttons are gone.
  }, [answer]);

  const save = () => downloadExport().then(() => setAnswer('saved'), () => setAnswer('failed'));
  const later = () => {
    pauseReminder();
    setAnswer('later');
  };

  if (!state) return null;
  if (answer) return <p ref={answerRef} tabIndex={-1} role="status" className="mt-4 text-sm text-slate-300 outline-none">{t(`dashboard.backup.${answer}`)}</p>;
  const { unsaved, lastExport } = state;
  const day = new Intl.DateTimeFormat(toLocaleTag(i18n.language === 'en' ? 'en' : 'de'), { dateStyle: 'medium' }).format(lastExport ?? 0);
  return (
    <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">
      <p className="text-sm leading-relaxed text-slate-300">
        {t(lastExport ? 'dashboard.backup.since' : 'dashboard.backup.never', { count: unsaved, date: day })}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="sm" variant="secondary" onClick={() => void save()}>{t('dashboard.backup.save')}</Button>
        <Button size="sm" variant="ghost" onClick={later}>{t('dashboard.backup.notNow')}</Button>
      </div>
    </div>
  );
};
