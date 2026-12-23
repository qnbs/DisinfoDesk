import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { storedAnalysis, type StoredResult } from '../../services/aiOrchestrationService';
import { AnalysisResult } from '../TheoryAnalysis';

/** What the user saved about an entry that is no longer in the catalog. It can be read, but not made anew. */
export const RetiredEntry: React.FC<{ id: string; title: string }> = ({ id, title }) => {
  const { t } = useTranslation();
  const [saved, setSaved] = useState<StoredResult | null>(null);
  const [isUnreadable, setIsUnreadable] = useState(false);

  useEffect(() => {
    let current = true;
    storedAnalysis(id).then((stored) => { if (current) setSaved(stored); }).catch(() => { if (current) setIsUnreadable(true); });
    return () => void (current = false);
  }, [id]);

  return (
    <div className="space-y-6">
      <p className="max-w-prose leading-relaxed text-slate-300">{t('detail.retired.text')}</p>
      {isUnreadable && <p role="alert" className="rounded-lg border border-amber-700 p-3 text-sm text-amber-200">{t('detail.retired.unreadable')}</p>}
      {saved && (
        <section aria-labelledby="saved-analysis" className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/40 p-5 md:p-6">
          <h2 id="saved-analysis" className="text-lg font-semibold text-white">{t('detail.retired.saved')}</h2>
          {saved.notes && (
            <div>
              <h3 className="mb-2 font-semibold text-white">{t('detail.retired.notes')}</h3>
              <p className="max-w-prose whitespace-pre-wrap leading-relaxed text-slate-300">{saved.notes}</p>
            </div>
          )}
          <AnalysisResult theory={{ id, title }} result={saved} historical isFinal />
        </section>
      )}
    </div>
  );
};
