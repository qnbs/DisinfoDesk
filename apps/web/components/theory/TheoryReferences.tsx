import React, { useId } from 'react';
import { Library } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Language, TheorySource } from '../../types';
import { pickLocalized, toLocaleTag } from '../../utils/localizedContent';

/**
 * The sources an entry was checked against (#368): what kind each is, what it documents for this entry, and when it
 * was read. Titles stay as published; the date is formatted in UTC so that it is the recorded day everywhere.
 */
export const TheoryReferences: React.FC<{ references: readonly TheorySource[]; language: Language }> = ({ references, language }) => {
  const { t } = useTranslation();
  const heading = useId();
  const day = new Intl.DateTimeFormat(toLocaleTag(language), { dateStyle: 'medium', timeZone: 'UTC' });
  return (
    <section aria-labelledby={heading} className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <h2 id={heading} className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
        <Library size={18} aria-hidden="true" className="text-accent-cyan" />
        {t('detail.furtherReading')}
      </h2>
      <ol className="space-y-5">
        {references.map((source) => {
          const note = pickLocalized(language, source.noteDe, source.noteEn);
          // An impossible date such as 2026-99-99 would make format() throw; then the date is left out.
          const checked = source.checkedOn ? new Date(source.checkedOn) : null;
          const checkedDay = checked && !Number.isNaN(checked.getTime()) ? day.format(checked) : null;
          const meta = [source.authors, source.publisher, source.publishedYear].filter(Boolean).join(' · ');
          return (
            <li key={source.url} className="border-l-2 border-accent-cyan/40 pl-4">
              {source.kind && (
                <p className="font-mono text-[10px] tracking-widest text-accent-cyan uppercase">{t(`detail.sourceKind.${source.kind}`)}</p>
              )}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-100 underline-offset-2 hover:text-accent-cyan hover:underline">
                {pickLocalized(language, source.titleDe, source.titleEn)}
              </a>
              {(meta || source.doi) && (
                <p className="mt-0.5 text-xs text-slate-400">
                  {meta}
                  {source.doi && `${meta ? ' · ' : ''}doi:${source.doi}`}
                </p>
              )}
              {note && <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{note}</p>}
              {checkedDay && <p className="mt-1 text-[11px] text-slate-400">{t('detail.checkedOn', { date: checkedDay })}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
