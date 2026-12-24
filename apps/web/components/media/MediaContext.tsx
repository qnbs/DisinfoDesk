import React from 'react';
import { AlertTriangle, Clapperboard, ExternalLink, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { MEDIA_ITEMS } from '../../data/media';
import { useAppSelector } from '../../store/hooks';
import { selectAllTheories } from '../../store/slices/theoriesSlice';
import type { MediaItem } from '../../types';
import { pickLocalized } from '../../utils/localizedContent';
import { mediaSources, mediaTitle } from '../../utils/mediaItems';
import { Card, SectionPanel } from '../ui/Common';
import { useLanguage } from '../../contexts/LanguageContext';

const HEADING = 'text-xs font-bold text-slate-400 mb-4 uppercase tracking-wider flex items-center gap-2';
const LINK = 'text-sm text-accent-cyan underline underline-offset-2 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded';

/** For works that spread false claims as fact: said on the card already, not only on the page. */
export const ContextNotice: React.FC<{ item: MediaItem; short?: boolean }> = ({ item, short = false }) => {
  const { t } = useTranslation();
  if (!item.contextOnly) return null;
  return (
    <p className={`flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/10 text-amber-300 ${short ? 'mb-2 px-2 py-1 text-[11px]' : 'mb-6 max-w-2xl p-3 text-sm'}`}>
      <AlertTriangle size={short ? 12 : 16} className="mt-0.5 shrink-0" aria-hidden="true" />
      {t(short ? 'mediaPage.context.short' : 'mediaPage.context.long')}
    </p>
  );
};

/** Directly below the description, because a claim without its answer must not stand alone. */
export const WhatIsTrue: React.FC<{ item: MediaItem }> = ({ item }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const note = pickLocalized(language, item.factCheckNoteDe, item.factCheckNoteEn);
  if (!note) return null;
  return (
    <div className="mb-2 max-w-2xl">
      <h2 className="mb-1 text-sm font-bold text-white">{t('mediaPage.context.whatIsTrue')}</h2>
      <p className="text-sm md:text-base leading-relaxed text-slate-300">{note}</p>
    </div>
  );
};

export const MediaSources: React.FC<{ item: MediaItem }> = ({ item }) => {
  const { t } = useTranslation();
  const sources = mediaSources(item, t('mediaPage.detail.sourceLabel'));
  if (sources.length === 0) return null;
  return (
    <ul className="space-y-2">
      {sources.map(({ title, url }) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noreferrer" className={`${LINK} break-words`}>
            {title} <ExternalLink size={12} className="inline" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
};

/** Entries of the archive that a work is about. */
export const MediaEntries: React.FC<{ item: MediaItem }> = ({ item }) => {
  const { t } = useTranslation();
  const entries = useAppSelector(selectAllTheories).filter(({ id }) => item.theoryIds?.includes(id));
  if (entries.length === 0) return null;
  return (
    <Card className="p-6">
      <h3 className={HEADING}><FileText size={14} aria-hidden="true" /> {t('mediaPage.context.entries')}</h3>
      <ul className="space-y-2">
        {entries.map(({ id, title }) => <li key={id}><Link to={`/archive/${id}`} className={LINK}>{title}</Link></li>)}
      </ul>
    </Card>
  );
};

/** Works about an entry or a person, on the page of that entry or person. */
export const RelatedMedia: React.FC<{ theoryId?: string; authorId?: string }> = ({ theoryId, authorId }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const items = MEDIA_ITEMS.filter(({ theoryIds = [], linkedAuthorIds = [] }) =>
    theoryIds.some((id) => id === theoryId) || linkedAuthorIds.some((id) => id === authorId));
  if (items.length === 0) return null;
  return (
    <SectionPanel headingId="related-media" title={t('mediaPage.context.related')} subtitle={t('mediaPage.context.relatedNote')} icon={Clapperboard} accent="purple">
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item.id}>
            <Link to={`/media/${item.id}`} className={LINK}>{mediaTitle(item, language)}</Link>
            <p className="mt-1 text-xs text-slate-400">{t(`mediaPage.type.${item.type}`)} · {item.year} · {item.creator}</p>
            <div className="mt-2"><ContextNotice item={item} short /></div>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
};
