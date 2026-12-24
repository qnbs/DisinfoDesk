import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import type { EpisodeWithFormat } from '../../data/onlineFormats';
import { useAppSelector } from '../../store/hooks';
import { selectAllTheories } from '../../store/slices/theoriesSlice';
import type { EpisodeGuest, EpisodeRole } from '../../types/formats';
import { pickLocalized, toLocaleTag } from '../../utils/localizedContent';
import { Badge } from '../ui/Common';

const LINK = 'text-slate-200 underline underline-offset-2 hover:text-accent-cyan';

/** The claim stands unchallenged there, so the way to the sources belongs next to it. */
const needsSources = (role: EpisodeRole): boolean => role === 'GUEST_CLAIMS' || role === 'FORMAT_CLAIMS' || role === 'LEGEND';

const isOnYouTube = (url: string): boolean => new URL(url).hostname === 'www.youtube.com';

const Guests: React.FC<{ guests: readonly EpisodeGuest[] }> = ({ guests }) => {
  const { t } = useTranslation();
  if (guests.length === 0) return null;
  return (
    <p className="text-xs text-slate-300">
      {t('mediaPage.formats.guests')}:{' '}
      {guests.map(({ name, authorId }, index) => (
        <React.Fragment key={name}>
          {index > 0 && ', '}
          {authorId ? <Link to={`/authors/${authorId}`} className={LINK}>{name}</Link> : name}
        </React.Fragment>
      ))}
    </p>
  );
};

const Entries: React.FC<{ ids: readonly string[]; currentId?: string; role: EpisodeRole }> = ({ ids, currentId, role }) => {
  const { t } = useTranslation();
  const theories = useAppSelector(selectAllTheories);
  const linked = theories.filter(({ id }) => ids.includes(id) && id !== currentId);
  return (
    <>
      {currentId && needsSources(role) && <p className="text-xs text-amber-300">{t('mediaPage.formats.sourcesHere')}</p>}
      {linked.length > 0 && (
        <p className="text-xs text-slate-300">
          {t(currentId ? 'mediaPage.formats.alsoIn' : 'mediaPage.formats.sourcesIn')}:{' '}
          {linked.map(({ id, title }, index) => (
            <React.Fragment key={id}>
              {index > 0 && ', '}
              <Link to={`/archive/${id}`} className={LINK}>{title}</Link>
            </React.Fragment>
          ))}
        </p>
      )}
    </>
  );
};

const Episode: React.FC<EpisodeWithFormat & { readonly theoryId?: string; readonly showFormat: boolean }> = ({ format, episode, theoryId, showFormat }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const day = new Intl.DateTimeFormat(toLocaleTag(language), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(episode.date));
  const facts = [day, t('mediaPage.formats.minutes', { minutes: Math.round(episode.seconds / 60) }), t(`mediaPage.formats.language.${format.language}`)];
  return (
    <li className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/50 p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
        <Badge label={t(`mediaPage.formats.role.${episode.role}`)} className="border-slate-700 bg-slate-800 text-slate-200" />
        {format.kind === 'SCENE' && <Badge label={t('mediaPage.formats.kind.SCENE')} className="border-amber-700 bg-slate-800 text-amber-300" />}
        {showFormat && <Link to={`/media/formats/${format.id}`} className={LINK}>{format.name}</Link>}
      </div>
      <a href={episode.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-baseline gap-1.5 break-words font-medium text-slate-100 underline-offset-2 hover:text-accent-cyan hover:underline">
        <span lang={format.language}>{episode.title}</span>
        <ExternalLink size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
        <span className="sr-only">{t(isOnYouTube(episode.url) ? 'mediaPage.formats.opensYouTube' : 'mediaPage.formats.opensWebsite')}</span>
      </a>
      <p className="text-xs text-slate-400">{facts.join(' · ')}</p>
      <p className="text-sm leading-relaxed text-slate-200">{pickLocalized(language, episode.noteDe, episode.noteEn)}</p>
      <Guests guests={episode.guests} />
      <Entries ids={episode.theoryIds} currentId={theoryId} role={episode.role} />
    </li>
  );
};

interface EpisodeListProps {
  readonly episodes: readonly EpisodeWithFormat[];
  /** The entry of the archive on whose page the list stands. */
  readonly theoryId?: string;
  readonly showFormat?: boolean;
}

export const EpisodeList: React.FC<EpisodeListProps> = ({ episodes, theoryId, showFormat = true }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      {/* Said once for the label, not again with every episode. */}
      {episodes.some(({ episode }) => episode.role === 'GUEST_CLAIMS') && <p className="text-xs text-slate-300">{t('mediaPage.formats.guestClaimsNote')}</p>}
      {episodes.some(({ format }) => format.kind === 'SCENE') && <p className="text-xs text-slate-300">{t('mediaPage.formats.sceneNote')}</p>}
      <ul className="space-y-3">
        {episodes.map((item) => <Episode key={item.episode.id} {...item} theoryId={theoryId} showFormat={showFormat} />)}
      </ul>
    </div>
  );
};
