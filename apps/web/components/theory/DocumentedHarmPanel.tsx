import React from 'react';
import { ExternalLink, FileWarning } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DocumentedHarm, Language } from '../../types';
import { SectionPanel } from '../ui/Common';

interface DocumentedHarmPanelProps {
  readonly harm?: DocumentedHarm;
  readonly language: Language;
}

function pickLocale(language: Language, de: string, en: string): string {
  return language === 'de' ? de : en;
}

/**
 * Displays documented harm, responsibility, and aftermath for `documented_case` entries (#569),
 * keeping documented real-world abuse distinct from conspiracy threat levels.
 */
export const DocumentedHarmPanel: React.FC<DocumentedHarmPanelProps> = ({ harm, language }) => {
  const { t } = useTranslation();
  if (!harm) return null;

  const cells: readonly { label: string; text: string }[] = [
    {
      label: t('detail.documentedHarm.affectedLabel'),
      text: pickLocale(language, harm.harmedDe, harm.harmedEn),
    },
    {
      label: t('detail.documentedHarm.responsibleLabel'),
      text: pickLocale(language, harm.responsibleDe, harm.responsibleEn),
    },
    {
      label: t('detail.documentedHarm.consequencesLabel'),
      text: pickLocale(language, harm.outcomeDe, harm.outcomeEn),
    },
  ];

  return (
    <SectionPanel
      headingId="documented-harm"
      eyebrow={t('detail.documentedHarm.eyebrow')}
      title={t('detail.documentedHarm.title')}
      subtitle={t('detail.documentedHarm.subtitle')}
      icon={FileWarning}
      accent="amber"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {cells.map(({ label, text }) => (
            <div key={label} className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5">
              <p className="mb-1.5 font-mono text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                {label}
              </p>
              <p className="text-xs leading-relaxed text-slate-200">{text}</p>
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            {t('detail.documentedHarm.sourcesLabel')}
          </p>
          <ul className="space-y-1.5">
            {harm.sources.map((source) => (
              <li
                key={source.url}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 text-xs"
              >
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-100 underline decoration-slate-600 underline-offset-2 hover:text-accent-cyan"
                >
                  <span className="truncate">{pickLocale(language, source.titleDe, source.titleEn)}</span>
                  <ExternalLink size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
                </a>
                <span className="font-mono text-[10px] text-slate-400">
                  {[source.publisher, source.publishedYear].filter(Boolean).join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SectionPanel>
  );
};
