import React from 'react';
import { Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatsFor } from '../../data/onlineFormats';
import type { OnlineFormat } from '../../types/formats';
import { pickLocalized } from '../../utils/localizedContent';
import { SectionPanel } from '../ui/Common';
import { FormatBadges } from './FormatBadges';
import { FormatWarning } from './FormatWarning';

const FormatCard: React.FC<{ format: OnlineFormat }> = ({ format }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <li className="relative flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/50 p-4 focus-within:border-accent-cyan hover:border-accent-cyan/60">
      <FormatBadges format={format} />
      <h3 className="font-semibold text-white">
        <Link to={`/media/formats/${format.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">{format.name}</Link>
      </h3>
      <p className="text-xs text-slate-400">
        {[format.makers, t('mediaPage.formats.since', { year: format.since }), t(`mediaPage.formats.language.${format.language}`)].join(' · ')}
      </p>
      <FormatWarning format={format} />
      {format.kind === 'SCENE' && <p className="text-xs text-amber-300">{t('mediaPage.formats.kindNote.SCENE')}</p>}
      <p className="text-sm leading-relaxed text-slate-300">{pickLocalized(language, format.aboutDe, format.aboutEn)}</p>
    </li>
  );
};

/** Channels, podcasts and shows have their own place, not between films and books. */
export const FormatsSection: React.FC = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <SectionPanel headingId="online-formats" title={t('mediaPage.formats.title')} subtitle={t('mediaPage.formats.noEvidence')} icon={Radio} accent="purple" className="mb-8">
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {formatsFor(language).map((format) => <FormatCard key={format.id} format={format} />)}
      </ul>
    </SectionPanel>
  );
};
