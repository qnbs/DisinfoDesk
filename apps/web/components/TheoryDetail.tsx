import React, { useEffect } from 'react';
import { ArrowLeft, BookOpen, Edit3, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { setActiveFile } from '../store/slices/uiSlice';
import type { Theory } from '../types';
import { resolveLinkedTheories } from '../utils/theoryCatalog';
import { ShareButton } from './ShareButton';
import { TheoryAnalysis } from './TheoryAnalysis';
import { TheoryImage } from './TheoryImage';
import { TheoryReferences } from './theory/TheoryReferences';
import { Button, PageFrame, PageHeader } from './ui/Common';
import { useAskInChat } from './useAskInChat';
import { getCollectionReturnLocation } from '@/hooks/useCollectionRestoration';

const BackLink: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const returnLocation = getCollectionReturnLocation(location.state);
  const onBack = () => {
    if (returnLocation?.route === 'archive') {
      navigate(returnLocation.identity, { replace: true, state: location.state });
    } else {
      navigate('/archive', { replace: true });
    }
  };
  return (
    <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 px-3 text-sm text-slate-300 hover:text-white">
      <ArrowLeft size={16} aria-hidden="true" /> {t('detail.back')}
    </button>
  );
};

/** What the collection itself says, with what it lacks. Own entries have other authors and other limits. */
const Summary: React.FC<{ theory: Theory }> = ({ theory: { shortDescription, tags, isUserCreated, references } }) => {
  const { t } = useTranslation();
  return (
    <section className="space-y-4">
      <p className="max-w-prose text-lg leading-relaxed text-slate-100">{shortDescription}</p>
      {tags.length > 0 && <p className="text-sm text-slate-400">{tags.join(' · ')}</p>}
      <p role="note" className="max-w-prose border-l-2 border-slate-600 pl-3 text-sm leading-relaxed text-slate-400">
        {t(isUserCreated ? 'detail.ownEntry' : references?.length ? 'detail.limitsWithSources' : 'detail.limits')}
      </p>
    </section>
  );
};

const Related: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const related = resolveLinkedTheories(theory, useAppSelector(selectAllTheories));
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="related" className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <h2 id="related" className="mb-3 text-lg font-semibold text-white">{t('detail.related')}</h2>
      <ul className="space-y-2">
        {related.map(({ id, title }) => (
        <li key={id}><Link to={`/archive/${id}`} state={location.state} className="text-slate-200 hover:text-accent-cyan">{title}</Link></li>
        ))}
      </ul>
    </section>
  );
};

const Discuss: React.FC<{ theory: Theory }> = ({ theory: { id, title } }) => {
  const { t } = useTranslation();
  const askInChat = useAskInChat();
  const discuss = () => askInChat(id, t('detail.question', { title }));
  return <Button variant="secondary" className="w-full" onClick={discuss} icon={<MessageSquare size={16} />}>{t('detail.discuss')}</Button>;
};

const TheoryPage: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  useEffect(() => void dispatch(setActiveFile(theory.id)), [theory.id, dispatch]);
  const facts = [theory.category, theory.dangerLevel, theory.originYear && t('detail.since', { year: theory.originYear })];

  return (
    <PageFrame>
      <PageHeader
        title={theory.title}
        subtitle={facts.filter(Boolean).join(' · ')}
        icon={BookOpen}
        actions={
          <>
            <BackLink />
            <ShareButton theory={theory} />
            {theory.isUserCreated && <Button variant="ghost" size="sm" onClick={() => navigate(`/editor/${theory.id}`)} icon={<Edit3 size={16} />}>{t('detail.edit')}</Button>}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <Summary theory={theory} />
          {theory.references && theory.references.length > 0 && <TheoryReferences references={theory.references} language={language} />}
          <TheoryAnalysis theory={theory} />
        </div>
        <div className="space-y-6">
          <Discuss theory={theory} />
          <Related theory={theory} />
          <TheoryImage theory={theory} />
        </div>
      </div>
    </PageFrame>
  );
};

export const TheoryDetail: React.FC = () => {
  const { t } = useTranslation();
  const { theoryId } = useParams<{ theoryId: string }>();
  const { language } = useLanguage();
  const theory = useAppSelector(selectAllTheories).find(({ id }) => id === theoryId);
  // A new entry or language starts anew, so that a late answer cannot appear under another heading.
  if (theory) return <TheoryPage key={`${theory.id}/${language}`} theory={theory} />;
  return (
    <PageFrame>
      <h1 className="mb-4 text-2xl font-semibold text-white">{t('detail.notFound')}</h1>
      <BackLink />
    </PageFrame>
  );
};

export default TheoryDetail;
