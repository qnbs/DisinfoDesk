import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import type { OnlineFormat } from '../../types/formats';
import { pickLocalized } from '../../utils/localizedContent';

/** Stands before everything else that is said about the format, on the card and on its page. */
export const FormatWarning: React.FC<{ format: OnlineFormat }> = ({ format }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  if (!format.warningDe || !format.warningEn) return null;
  return (
    <div role="note" aria-label={t('mediaPage.formats.warning')} className="flex gap-3 rounded-lg border-2 border-red-500 bg-slate-900 p-4">
      <TriangleAlert size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-red-400" />
      <p className="text-sm font-medium leading-relaxed text-slate-100">{pickLocalized(language, format.warningDe, format.warningEn)}</p>
    </div>
  );
};
