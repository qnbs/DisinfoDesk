import React, { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { ExportReadError, readExportFile, type ExportContent, type ExportProblem } from '../../services/exportReader';
import { compareExport, restoreExport, type RestoreRow } from '../../services/exportRestore';
import { useAppDispatch, useAppStore } from '../../store/hooks';
import { toLocaleTag } from '../../utils/localizedContent';
import { Button } from '../ui/Common';

type Step =
  | { readonly name: 'idle' | 'reading' }
  | { readonly name: 'preview'; readonly content: ExportContent; readonly rows: readonly RestoreRow[] }
  | { readonly name: 'done'; readonly added: number }
  | { readonly name: 'error'; readonly problem: ExportProblem | 'FAILED' };

const sumAdded = (rows: readonly RestoreRow[]): number => rows.reduce((sum, { added }) => sum + added, 0);
const failed = (error: unknown): Step => ({ name: 'error', problem: error instanceof ExportReadError ? error.problem : 'FAILED' });

function useRestore() {
  const store = useAppStore();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState<Step>({ name: 'idle' });

  const read = async (file: File) => {
    setStep({ name: 'reading' });
    try {
      const content = await readExportFile(file);
      setStep({ name: 'preview', content, rows: await compareExport(content, store.getState().theories) });
    } catch (error) {
      setStep(failed(error));
    }
  };

  const restore = async (content: ExportContent, added: number) => {
    setStep({ name: 'reading' });
    try {
      await restoreExport(content, dispatch);
      setStep({ name: 'done', added });
    } catch (error) {
      setStep(failed(error));
    }
  };

  return { step, read, restore, reset: () => setStep({ name: 'idle' }) };
}

const Preview: React.FC<{ content: ExportContent; rows: readonly RestoreRow[] }> = ({ content, rows }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <>
      {content.savedAt !== null && (
        <p>{t('settings.restore.savedAt', { date: new Intl.DateTimeFormat(toLocaleTag(language), { dateStyle: 'long' }).format(content.savedAt) })}</p>
      )}
      <ul className="list-disc space-y-1 pl-5">
        {rows.map(({ kind, added, existing }) => (
          <li key={kind}>{t('settings.restore.row', { label: t(`settings.restore.kind.${kind}`), added, existing })}</li>
        ))}
      </ul>
      {content.unreadable > 0 && <p className="text-amber-300">{t('settings.restore.unreadable', { count: content.unreadable })}</p>}
      {sumAdded(rows) === 0 && <p>{t('settings.restore.nothing')}</p>}
    </>
  );
};

const Status: React.FC<{ step: Step }> = ({ step }) => {
  const { t } = useTranslation();
  switch (step.name) {
    case 'reading': return <p>{t('settings.restore.reading')}</p>;
    case 'preview': return <Preview content={step.content} rows={step.rows} />;
    case 'done': return <p>{t('settings.restore.done', { count: step.added })}</p>;
    case 'error': return <p className="text-red-300">{t(`settings.restore.error.${step.problem}`)}</p>;
    default: return null;
  }
};

/** Reads an export back in (#209): shows first what would be added, and adds it only after a confirmation. */
export const RestoreExport: React.FC = () => {
  const { t } = useTranslation();
  const { step, read, restore, reset } = useRestore();
  const inputRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const choose = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // The same file can be chosen again.
    if (file) void read(file);
  };

  // Every step replaces the button that led to it, so the focus follows to the text that says what happened.
  const lastStep = useRef(step.name);
  useEffect(() => {
    if (lastStep.current !== step.name) statusRef.current?.focus();
    lastStep.current = step.name;
  }, [step.name]);

  return (
    <section aria-labelledby="restore-export" className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
      <h2 id="restore-export" className="text-sm font-semibold text-white">{t('settings.restore.title')}</h2>
      <p className="text-sm leading-relaxed text-slate-300">{t('settings.restore.intro')}</p>
      <div ref={statusRef} tabIndex={-1} role="status" className="space-y-2 text-sm leading-relaxed text-slate-200 outline-none"><Status step={step} /></div>
      <input ref={inputRef} type="file" accept=".json,application/json" onChange={choose} aria-label={t('settings.restore.choose')} className="hidden" />
      {step.name === 'preview' && sumAdded(step.rows) > 0 ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => void restore(step.content, sumAdded(step.rows))}>{t('settings.restore.confirm')}</Button>
          <Button variant="secondary" onClick={reset}>{t('settings.restore.cancel')}</Button>
        </div>
      ) : (
        <Button variant="secondary" icon={<Upload size={16} />} disabled={step.name === 'reading'} onClick={() => inputRef.current?.click()}>{t('settings.restore.choose')}</Button>
      )}
    </section>
  );
};
