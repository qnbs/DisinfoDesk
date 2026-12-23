import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { savedAnalysesOf, type StoredResult } from '../../services/aiOrchestrationService';
import { AnalysisResult } from '../TheoryAnalysis';

interface Entry {
  id: string;
  title: string;
}

const Saved: React.FC<{ entry: Entry; result: StoredResult }> = ({ entry, result }) => {
  const { t } = useTranslation();
  return (
    <section aria-label={t('detail.retired.saved')} className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/40 p-5 md:p-6">
      <h2 className="text-lg font-semibold text-white">{t('detail.retired.saved')}</h2>
      {result.notes && (
        <div>
          <h3 className="mb-2 font-semibold text-white">{t('detail.retired.notes')}</h3>
          <p className="max-w-prose whitespace-pre-wrap leading-relaxed text-slate-300">{result.notes}</p>
        </div>
      )}
      <AnalysisResult theory={entry} result={result} historical isFinal />
    </section>
  );
};

/** What the user saved about an entry that is no longer in the catalog. It can be read, but not made anew. */
export const RetiredEntry: React.FC<Entry> = ({ id, title }) => {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<StoredResult[]>([]);
  const [isUnreadable, setIsUnreadable] = useState(false);

  useEffect(() => {
    let current = true;
    savedAnalysesOf(id).then((stored) => { if (current) setSaved(stored); }).catch(() => { if (current) setIsUnreadable(true); });
    return () => void (current = false);
  }, [id]);

  return (
    <div className="space-y-6">
      <p className="max-w-prose leading-relaxed text-slate-300">{t('detail.retired.text')}</p>
      {isUnreadable && <p role="alert" className="rounded-lg border border-amber-700 p-3 text-sm text-amber-200">{t('detail.retired.unreadable')}</p>}
      {saved.map((result, index) => <Saved key={index} entry={{ id, title }} result={result} />)}
    </div>
  );
};
