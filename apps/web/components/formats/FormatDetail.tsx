import React from 'react';
import { ArrowLeft, ExternalLink, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { ONLINE_FORMATS } from '../../data/onlineFormats';
import type { OnlineFormat } from '../../types/formats';
import { pickLocalized, toLocaleTag } from '../../utils/localizedContent';
import { PageFrame, PageHeader, SectionPanel } from '../ui/Common';
import { EpisodeList } from './EpisodeList';
import { FormatBadges } from './FormatBadges';
import { FormatWarning } from './FormatWarning';

const BackLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Link to="/media" className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-300 hover:text-white">
      <ArrowLeft size={16} aria-hidden="true" /> {t('search.context.backToMedia')}
    </Link>
  );
};

const ExternalLinks: React.FC<{ links: readonly { readonly label: string; readonly url: string }[] }> = ({ links }) => (
  <ul className="space-y-2">
    {links.map(({ label, url }) => (
      <li key={url}>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-baseline gap-1.5 text-sm text-slate-200 underline-offset-2 hover:text-accent-cyan hover:underline">
          <span>{label}</span>
          <ExternalLink size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
        </a>
      </li>
    ))}
  </ul>
);

const About: React.FC<{ format: OnlineFormat }> = ({ format }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const parts = [
    ['about', pickLocalized(language, format.aboutDe, format.aboutEn)],
    ['strengths', pickLocalized(language, format.strengthsDe, format.strengthsEn)],
    ['limits', pickLocalized(language, format.limitsDe, format.limitsEn)],
  ] as const;
  return (
    <SectionPanel headingId="format-about" title={t(`mediaPage.formats.kind.${format.kind}`)} subtitle={t(`mediaPage.formats.kindNote.${format.kind}`)} accent="purple">
      <div className="mb-4"><FormatBadges format={format} /></div>
      <dl className="space-y-4">
        {parts.map(([key, text]) => (
          <div key={key}>
            <dt className="mb-1 text-xs font-semibold text-slate-400">{t(`mediaPage.formats.${key}`)}</dt>
            <dd className="max-w-prose text-sm leading-relaxed text-slate-200">{text}</dd>
          </div>
        ))}
      </dl>
    </SectionPanel>
  );
};

const FormatPage: React.FC<{ format: OnlineFormat }> = ({ format }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const checked = new Intl.DateTimeFormat(toLocaleTag(language), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(format.checkedOn));
  const facts = [format.makers, t('mediaPage.formats.since', { year: format.since }), t(`mediaPage.formats.language.${format.language}`)];
  const sources = format.sources.map(({ title, url, isOwnStatement }) => ({ url, label: isOwnStatement ? `${title} (${t('mediaPage.formats.ownStatement')})` : title }));
  return (
    <PageFrame>
      <PageHeader title={format.name} subtitle={facts.join(' · ')} icon={Radio} actions={<BackLink />} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <FormatWarning format={format} />
          <About format={format} />
          {format.episodes.length > 0 && (
            <SectionPanel headingId="format-episodes" title={t('mediaPage.formats.episodes')} subtitle={t('mediaPage.formats.noEvidence')} accent="purple">
              <EpisodeList episodes={format.episodes.map((episode) => ({ format, episode }))} showFormat={false} />
            </SectionPanel>
          )}
        </div>
        <div className="space-y-6">
          {format.platforms.length > 0 && (
            <SectionPanel headingId="format-platforms" title={t('mediaPage.formats.platforms')} accent="neutral">
              <ExternalLinks links={format.platforms.map(({ name, url }) => ({ label: name, url }))} />
            </SectionPanel>
          )}
          <SectionPanel headingId="format-sources" title={t('mediaPage.formats.sources')} subtitle={t('mediaPage.formats.checked', { date: checked })} accent="neutral">
            <ExternalLinks links={sources} />
          </SectionPanel>
        </div>
      </div>
    </PageFrame>
  );
};

export const FormatDetail: React.FC = () => {
  const { t } = useTranslation();
  const { formatId } = useParams<{ formatId: string }>();
  const format = ONLINE_FORMATS.find(({ id }) => id === formatId);
  if (format) return <FormatPage format={format} />;
  return (
    <PageFrame>
      <PageHeader title={t('mediaPage.formats.notFound')} icon={Radio} actions={<BackLink />} />
    </PageFrame>
  );
};
