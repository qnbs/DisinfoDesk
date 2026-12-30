import React, { useCallback, useEffect } from 'react';
import { ArrowLeft, BookOpen, Edit3, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { assessedClaimsOf, documentedHarmOf } from '../data/assessments';
import { episodesOfTheory } from '../data/onlineFormats';
import { sourcesOf } from '../data/references';
import { retiredTitle } from '../data/retiredEntries';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { setActiveFile } from '../store/slices/uiSlice';
import type { Theory } from '../types';
import { resolveLinkedTheories } from '../utils/theoryCatalog';
import { ShareButton } from './ShareButton';
import { TheoryAnalysis } from './TheoryAnalysis';
import { TheoryImage } from './TheoryImage';
import { WatchAndListen } from './formats/WatchAndListen';
import { RelatedMedia } from './media/MediaContext';
import { AssessedClaimsPanel } from './theory/AssessedClaimsPanel';
import { DocumentedHarmPanel } from './theory/DocumentedHarmPanel';
import { EvidenceRubricPanel } from './theory/EvidenceRubricPanel';
import { NarrationBar } from './theory/NarrationBar';
import { RetiredEntry } from './theory/RetiredEntry';
import { ResearchLandscapePanel } from './theory/ResearchLandscapePanel';
import { TheoryReferences } from './theory/TheoryReferences';
import { Button, PageFrame, PageHeader, SectionPanel } from './ui/Common';
import { useAskInChat } from './useAskInChat';
import { resolveCollectionReturn } from '@/hooks/useCollectionRestoration';
import { useTheoryDetailRouteCommands } from '@/hooks/useRouteCommands';

type TheoryBackLabelKey = 'detail.back' | 'detail.backToAnalyses';

function useArchiveReturn(): { onBack: () => void; backLabelKey: TheoryBackLabelKey; isAnalysesReturn: boolean } {
  const navigate = useNavigate();
  const location = useLocation();
  const resolved = resolveCollectionReturn(location.state, 'archive');
  const onBack = useCallback(() => {
    const { target, preserveState } = resolveCollectionReturn(location.state, 'archive');
    navigate(target, preserveState ? { replace: true, state: location.state } : { replace: true });
  }, [location.state, navigate]);

  return {
    onBack,
    backLabelKey: resolved.isAnalysesReturn ? 'detail.backToAnalyses' : 'detail.back',
    isAnalysesReturn: resolved.isAnalysesReturn,
  };
}

const BackLink: React.FC<{ onBack: () => void; labelKey: TheoryBackLabelKey }> = ({ onBack, labelKey }) => {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 px-3 text-sm text-slate-300 hover:text-white">
      <ArrowLeft size={16} aria-hidden="true" /> {t(labelKey)}
    </button>
  );
};

/** What the collection itself says, with what it lacks. Own entries have other authors and other limits. */
const Summary: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const { shortDescription, tags, isUserCreated } = theory;
  return (
    <section id="entry-summary" tabIndex={-1} className="scroll-mt-6 space-y-4 focus:outline-none focus:ring-2 focus:ring-accent-cyan">
      <p className="max-w-prose text-lg leading-relaxed text-slate-100">{shortDescription}</p>
      {tags.length > 0 && <p className="text-sm text-slate-400">{tags.join(' · ')}</p>}
      <p role="note" className="max-w-prose border-l-2 border-slate-600 pl-3 text-sm leading-relaxed text-slate-400">
        {t(isUserCreated ? 'detail.ownEntry' : sourcesOf(theory).length ? 'detail.limitsWithSources' : 'detail.limits')}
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
    <SectionPanel headingId="related" title={t('detail.related')} accent="neutral">
      <ul className="space-y-2">
        {related.map(({ id, title }) => (
          <li key={id}>
            <Link to={`/archive/${id}`} state={location.state} className="text-slate-200 hover:text-accent-cyan">
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
};

const Discuss: React.FC<{ onDiscuss: () => void }> = ({ onDiscuss }) => {
  const { t } = useTranslation();
  return <Button variant="secondary" className="w-full" onClick={onDiscuss} icon={<MessageSquare size={16} />}>{t('detail.discuss')}</Button>;
};

const TheoryPage: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const askInChat = useAskInChat();
  const { onBack, backLabelKey, isAnalysesReturn } = useArchiveReturn();
  const onDiscuss = useCallback(() => askInChat(theory.id, t('detail.question', { title: theory.title })), [askInChat, t, theory.id, theory.title]);
  const onEdit = useCallback(() => navigate(`/editor/${theory.id}`), [navigate, theory.id]);

  useEffect(() => void dispatch(setActiveFile(theory.id)), [theory.id, dispatch]);
  useTheoryDetailRouteCommands({
    t,
    theoryTitle: theory.title,
    isUserCreated: Boolean(theory.isUserCreated),
    isAnalysesReturn,
    onDiscuss,
    onEdit,
    onBack,
  });

  const references = sourcesOf(theory);
  const assessedClaims = assessedClaimsOf(theory);
  const documentedHarm = documentedHarmOf(theory);
  const entryTypeLabel = theory.entryType ? t(`detail.entryType.${theory.entryType}.label`) : undefined;
  const facts = [
    theory.category,
    entryTypeLabel,
    theory.dangerLevel,
    theory.originYear && t('detail.since', { year: theory.originYear }),
  ];

  return (
    <PageFrame>
      <PageHeader
        title={theory.title}
        subtitle={facts.filter(Boolean).join(' · ')}
        icon={BookOpen}
        actions={
          <>
            <BackLink onBack={onBack} labelKey={backLabelKey} />
            <ShareButton theory={theory} />
            {theory.isUserCreated && <Button variant="ghost" size="sm" onClick={onEdit} icon={<Edit3 size={16} />}>{t('detail.edit')}</Button>}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <Summary theory={theory} />
          <NarrationBar
            theory={theory}
            language={language}
            references={references}
            assessedClaims={assessedClaims}
            documentedHarm={documentedHarm}
          />
          <DocumentedHarmPanel harm={documentedHarm} language={language} />
          <AssessedClaimsPanel
            entryType={theory.entryType}
            assessedClaims={assessedClaims}
            language={language}
          />
          <EvidenceRubricPanel references={references} assessedClaims={assessedClaims} />
          {references.length > 0 && <TheoryReferences references={references} language={language} />}
          <WatchAndListen episodes={episodesOfTheory(theory.id)} theoryId={theory.id} />
          <RelatedMedia theoryId={theory.id} />
          <TheoryAnalysis theory={theory} />
          <ResearchLandscapePanel language={language} />
        </div>
        <div className="space-y-6">
          <Discuss onDiscuss={onDiscuss} />
          <Related theory={theory} />
          <TheoryImage theory={theory} />
        </div>
      </div>
    </PageFrame>
  );
};

const TheoryNotFound: React.FC<{ id?: string; onBack: () => void; backLabelKey: TheoryBackLabelKey; isAnalysesReturn: boolean }> = ({
  id = '', onBack, backLabelKey, isAnalysesReturn,
}) => {
  const { t } = useTranslation();
  const retired = retiredTitle(id, useLanguage().language);
  useTheoryDetailRouteCommands({
    t,
    theoryTitle: null,
    isUserCreated: false,
    isAnalysesReturn,
    onBack,
  });
  return (
    <PageFrame>
      <h1 className="mb-4 text-2xl font-semibold text-white">{retired ?? t('detail.notFound')}</h1>
      {retired && <RetiredEntry key={id} id={id} title={retired} />}
      <BackLink onBack={onBack} labelKey={backLabelKey} />
    </PageFrame>
  );
};

export const TheoryDetail: React.FC = () => {
  const { theoryId } = useParams<{ theoryId: string }>();
  const { language } = useLanguage();
  const { onBack, backLabelKey, isAnalysesReturn } = useArchiveReturn();
  const theory = useAppSelector(selectAllTheories).find(({ id }) => id === theoryId);
  // A new entry or language starts anew, so that a late answer cannot appear under another heading.
  if (theory) return <TheoryPage key={`${theory.id}/${language}`} theory={theory} />;
  return <TheoryNotFound id={theoryId} onBack={onBack} backLabelKey={backLabelKey} isAnalysesReturn={isAnalysesReturn} />;
};

export default TheoryDetail;
