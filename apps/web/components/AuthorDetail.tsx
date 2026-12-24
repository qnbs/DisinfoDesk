import React, { createContext, useContext, useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Book,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Feather,
  Globe,
  Link2,
  Scroll,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { episodesOfAuthor } from '../data/onlineFormats';
import type { Author, AuthorSource, Theory } from '../types';
import { pickLocalized, toLocaleTag } from '../utils/localizedContent';
import {
  findAuthorRelatedTheories,
  findCoIndexedAuthors,
  type CoIndexedAuthor,
} from '../utils/authorConnections';
import { WatchAndListen } from './formats/WatchAndListen';
import { RelatedMedia } from './media/MediaContext';
import { PageFrame, PageHeader, Card, Button, Badge } from './ui/Common';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAllAuthors, selectAuthorById } from '../store/slices/authorsSlice';
import { selectAllTheories, setSearch } from '../store/slices/theoriesSlice';
import type { RootState } from '../store/store';
import { getCollectionReturnLocation } from '@/hooks/useCollectionRestoration';

const EMPTY_THEORIES: readonly Theory[] = [];

const selectTheoriesOrEmpty = (state: RootState): readonly Theory[] =>
  state.theories ? selectAllTheories(state) : EMPTY_THEORIES;

const resolveAuthorNavigation = (locationState: unknown) => {
  const returnLocation = getCollectionReturnLocation(locationState);
  if (returnLocation?.route === 'authors') {
    return {
      backTarget: returnLocation.identity,
      backState: locationState,
      peerLinkState: locationState,
    };
  }
  return {
    backTarget: '/authors',
    backState: undefined,
    peerLinkState: undefined,
  };
};

const useAuthorDetailLogic = () => {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { authorId = '' } = useParams<{ authorId: string }>();

  const author = useAppSelector((state: RootState) => selectAuthorById(state, authorId));
  const allAuthors = useAppSelector((state: RootState) => selectAllAuthors(state));
  const allTheories = useAppSelector(selectTheoriesOrEmpty);

  const relatedTheories = useMemo(
    () => (author ? findAuthorRelatedTheories(author, allTheories) : []),
    [author, allTheories],
  );

  const coIndexedAuthors = useMemo(
    () => (author ? findCoIndexedAuthors(author, allAuthors, 4) : []),
    [author, allAuthors],
  );

  const { backTarget, backState, peerLinkState } = resolveAuthorNavigation(location.state);

  const onBack = () => navigate(backTarget, { replace: true, state: backState });

  const onSearchRelated = () => {
    if (author) dispatch(setSearch(author.name));
    navigate('/archive');
  };

  return {
    t,
    language,
    author,
    relatedTheories,
    coIndexedAuthors,
    peerLinkState,
    onBack,
    onSearchRelated,
  };
};

const AuthorDetailContext = createContext<ReturnType<typeof useAuthorDetailLogic> | undefined>(undefined);
const useAuthorDetail = () => {
  const ctx = useContext(AuthorDetailContext);
  if (!ctx) throw new Error('useAuthorDetail missing provider');
  return ctx;
};

const DetailHeader: React.FC = () => {
  const { author, t, onBack } = useAuthorDetail();
  if (!author) return null;
  return (
    <PageHeader
      title={author.name}
      subtitle={`${author.nationality} · ${author.lifespan}`}
      icon={Feather}
      actions={(
        <Button
          variant="ghost"
          onClick={onBack}
          size="sm"
          icon={<ArrowLeft size={16} aria-hidden="true" />}
        >
          {t('detail.backToLibrary')}
        </Button>
      )}
    />
  );
};

const PortraitDossierCard: React.FC<{ readonly author: Author }> = ({ author }) => {
  const { t } = useTranslation();
  const isSourceChecked = Boolean(author.checkedOn && author.sources && author.sources.length > 0);

  return (
    <Card className="p-0 bg-slate-900 border-slate-800 overflow-hidden relative group">
      <div className="appearance-dark-island h-64 overflow-hidden relative bg-slate-950">
        <img
          src={author.imageUrl}
          alt=""
          className="w-full h-full object-cover transition-transform duration-700 motion-reduce:transition-none group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent"
        />
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
          <Badge
            label={author.nationality}
            className="bg-slate-950/90 backdrop-blur border-white/25 text-white"
          />
          <span className="rounded-md bg-slate-950/80 px-2.5 py-0.5 text-xs text-white font-mono font-bold border border-white/15">
            {author.lifespan}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/50 px-5 py-2.5">
        <p className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
          <Sparkles size={12} aria-hidden="true" className="shrink-0 text-accent-cyan" />
          <span>{t('authors.detail.generatedArtNote')}</span>
        </p>
      </div>

      <div className="p-6 space-y-6 relative bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono font-semibold ${
              isSourceChecked
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            {isSourceChecked && <CheckCircle2 size={12} aria-hidden="true" />}
            {isSourceChecked ? t('authors.detail.sourceCheckedBadge') : t('authors.detail.unreviewedBadge')}
          </span>
        </div>

        <div>
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Book size={13} aria-hidden="true" className="text-accent-cyan" />
            {t('authors.works')}
          </h2>
          <ul className="space-y-2">
            {author.keyWorks.map((work) => (
              <li
                key={work}
                className="text-sm text-slate-300 pl-3 border-l-2 border-slate-700 hover:border-accent-cyan hover:text-white transition-colors py-1"
              >
                {work}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
};

/** The sources that the facts of the profile were checked against (#139). */
const AuthorSources: React.FC<{ readonly sources: AuthorSource[] }> = ({ sources }) => {
  const { t } = useTranslation();
  return (
    <Card className="p-6 border-slate-800 bg-slate-900/50">
      <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
        <Link2 size={13} className="text-accent-cyan" aria-hidden="true" />
        {t('authors.detail.sources')}
      </h2>
      <ul className="space-y-2.5 text-sm">
        {sources.map(({ label, url }) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-accent-cyan underline-offset-2 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <span>{label}</span>
              <ExternalLink size={12} aria-hidden="true" className="shrink-0 opacity-80" />
            </a>
          </li>
        ))}
      </ul>
    </Card>
  );
};

const RelatedArchiveCard: React.FC<{
  readonly theories: readonly Theory[];
  readonly onSearchRelated: () => void;
}> = ({ theories, onSearchRelated }) => {
  const { t } = useTranslation();
  return (
    <Card className="p-6 border-slate-800 bg-slate-900/50">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Scroll size={13} aria-hidden="true" className="text-accent-cyan" />
            {t('authors.detail.relatedArchive')}
          </h2>
          <p className="mt-1 text-xs text-slate-400">{t('authors.detail.relatedArchiveNote')}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Search size={14} aria-hidden="true" className="shrink-0" />}
          className="text-xs shrink-0"
          onClick={onSearchRelated}
        >
          {t('authors.detail.searchDatabaseForAuthor')}
        </Button>
      </div>

      {theories.length > 0 ? (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {theories.map((theory) => (
            <li key={theory.id}>
              <Link
                to={`/archive/${theory.id}`}
                aria-label={`${t('authors.detail.openTheory')}: ${theory.title}`}
                className="group flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition-colors hover:border-accent-cyan/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 mb-1.5">
                    <span>{theory.category}</span>
                    <span>{theory.originYear}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white group-hover:text-accent-cyan transition-colors">
                    {theory.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 line-clamp-2 leading-relaxed">
                    {theory.shortDescription}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-accent-cyan">
                  {t('authors.detail.openTheory')}
                  <ChevronRight size={13} aria-hidden="true" className="transition-transform motion-reduce:transition-none group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs font-mono text-slate-400">{t('authors.detail.noArchiveMatches')}</p>
      )}
    </Card>
  );
};

const SharedTopicsCard: React.FC<{
  readonly coIndexed: readonly CoIndexedAuthor[];
  readonly returnState: unknown;
}> = ({ coIndexed, returnState }) => {
  const { t } = useTranslation();
  if (coIndexed.length === 0) return null;

  return (
    <Card className="p-6 border-slate-800 bg-slate-900/50">
      <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
        <Users size={13} aria-hidden="true" className="text-accent-purple" />
        {t('authors.detail.sharedTopics')}
      </h2>
      <p className="mt-1 text-xs text-slate-400 mb-4">{t('authors.detail.sharedTopicsNote')}</p>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coIndexed.map(({ author: peer, sharedTopics }) => (
          <li key={peer.id}>
            <Link
              to={`/authors/${peer.id}`}
              state={returnState}
              aria-label={`${t('authors.detail.openProfile')}: ${peer.name}`}
              className="group flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 transition-colors hover:border-accent-purple/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white group-hover:text-accent-cyan transition-colors">
                  {peer.name}
                </span>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">{peer.lifespan}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sharedTopics.map((topic) => (
                  <Badge key={topic} label={topic} className="bg-slate-800 border-slate-700 text-slate-300" />
                ))}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
};

const DetailContent: React.FC = () => {
  const { author, t, language, relatedTheories, coIndexedAuthors, peerLinkState, onSearchRelated } = useAuthorDetail();
  if (!author) {
    return (
      <div className="text-center p-20 text-red-500 font-mono">
        {t('authors.detail.fileMissing')}
      </div>
    );
  }

  const formattedCheckDate = author.checkedOn
    ? new Intl.DateTimeFormat(toLocaleTag(language), {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(new Date(author.checkedOn))
    : null;
  const disclaimerText = pickLocalized(language, author.disclaimerDe, author.disclaimerEn);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
      <div className="lg:col-span-4 space-y-6">
        <PortraitDossierCard author={author} />
        <Card className="p-6 border-slate-800 bg-slate-900/50">
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
            {t('authors.detail.focusAreas')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {author.focusAreas.map((area) => (
              <Badge key={area} label={area} className="bg-slate-800 border-slate-700 text-slate-300" />
            ))}
          </div>
        </Card>
      </div>

      <div className="lg:col-span-8 space-y-6">
        <Card className="p-4 border-yellow-700/40 bg-amber-500/10">
          <p className="text-xs text-yellow-200 leading-relaxed mb-2">
            {/* The ISO date is midnight UTC; formatted in UTC, it stays the recorded day in every time zone. */}
            {formattedCheckDate
              ? t('authors.detail.checked', { date: formattedCheckDate })
              : t('authors.detail.unreviewed')}
          </p>
          {disclaimerText && (
            <p className="text-xs text-yellow-200 leading-relaxed">{disclaimerText}</p>
          )}
        </Card>

        <Card variant="glass" className="p-6 sm:p-8 relative overflow-hidden">
          <div aria-hidden="true" className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
            <Globe size={120} />
          </div>
          <h2 className="text-lg font-bold text-white mb-5 border-b border-white/5 pb-4 flex items-center gap-2">
            <Feather size={18} aria-hidden="true" className="text-accent-cyan" />
            {t('authors.detail.profileSummary')}
          </h2>
          <div className="max-w-none text-slate-200 leading-relaxed font-sans text-base">
            <p className="whitespace-pre-line">{pickLocalized(language, author.bioDe, author.bioEn)}</p>
          </div>
        </Card>

        {author.sources && author.sources.length > 0 && <AuthorSources sources={author.sources} />}

        <WatchAndListen episodes={episodesOfAuthor(author.id)} />

        <RelatedMedia authorId={author.id} />

        <RelatedArchiveCard theories={relatedTheories} onSearchRelated={onSearchRelated} />

        <SharedTopicsCard coIndexed={coIndexedAuthors} returnState={peerLinkState} />
      </div>
    </div>
  );
};

export const AuthorDetail: React.FC = () => (
  <AuthorDetailContext.Provider value={useAuthorDetailLogic()}>
    <PageFrame>
      <DetailHeader />
      <DetailContent />
    </PageFrame>
  </AuthorDetailContext.Provider>
);

export default AuthorDetail;
