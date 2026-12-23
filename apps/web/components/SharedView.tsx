import React, { useMemo } from 'react';
import { AlertTriangle, BookOpen, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { parseShareLink } from '@/services/shareService';
import { resolveShared, type SharedContent } from '@/services/shareSchema';
import { PageFrame, Card } from './ui/Common';

const HomeLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <a
      href="#/"
      className="inline-flex items-center gap-1.5 text-sm text-accent-cyan underline hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded"
    >
      {t('shared.home')}
    </a>
  );
};

const InvalidLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Card variant="glass" className="p-6 sm:p-8 mt-8">
      <div className="flex flex-col items-center justify-center py-8 text-center gap-4" role="alert">
        <AlertTriangle size={48} className="text-red-400" aria-hidden="true" />
        <h1 className="text-xl font-bold text-white">{t('shared.invalidTitle')}</h1>
        <p className="text-slate-300 text-sm max-w-md leading-relaxed">{t('shared.invalidText')}</p>
        <div className="pt-2">
          <HomeLink />
        </div>
      </div>
    </Card>
  );
};

/** Not PageHeader: that one adds a green status badge, which would look like approval, and cuts titles. */
const Heading: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <header className="mb-6 border-b border-slate-800/80 pb-4">
    <h1 className="text-xl sm:text-2xl font-bold text-white break-words">{title}</h1>
    <p className="mt-1 text-sm text-slate-300 font-mono">{subtitle}</p>
  </header>
);

const ArchiveLink: React.FC<{ id: string }> = ({ id }) => {
  const { t } = useTranslation();
  return (
    <a
      href={`#/archive/${id}`}
      className="inline-flex items-center gap-1.5 text-sm text-accent-cyan underline hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan rounded"
    >
      <span>{t('shared.openInArchive')}</span>
      <ExternalLink size={13} aria-hidden="true" />
    </a>
  );
};

/** Text of the bundled archive. Nothing here comes from the link. */
const CatalogEntry: React.FC<{ content: Extract<SharedContent, { kind: 'catalog' }> }> = ({ content: { theory } }) => {
  const { t } = useTranslation();
  return (
    <>
      <Heading title={theory.title} subtitle={t('shared.catalogSubtitle')} />
      <Card variant="glass" className="p-5 sm:p-6" contentClassName="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-accent-cyan">
            <BookOpen size={13} aria-hidden="true" />
            {theory.category}
          </span>
          {theory.originYear && <span>· {theory.originYear}</span>}
        </div>
        <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
          {theory.shortDescription}
        </p>
        <p className="rounded-lg border border-yellow-500/30 bg-yellow-950/30 px-3 py-2.5 text-xs text-yellow-200">
          {t('shared.unreviewed')}
        </p>
        <div className="pt-1">
          <ArchiveLink id={theory.id} />
        </div>
      </Card>
    </>
  );
};

/** The title is ours, not the one in the link. */
const RetiredEntry: React.FC<{ id: string; title: string }> = ({ id, title }) => {
  const { t } = useTranslation();
  return (
    <>
      <Heading title={title} subtitle={t('shared.catalogSubtitle')} />
      <p className="max-w-prose leading-relaxed text-slate-300">{t('detail.retired.text')}</p>
      <ArchiveLink id={id} />
    </>
  );
};

/**
 * Text that somebody put into a link. The notice comes first, cannot be dismissed, and the
 * heading of the page is ours. No badges, verdicts or exports that could look like approval.
 */
const ForeignText: React.FC<{ content: Extract<SharedContent, { kind: 'user' }> }> = ({ content: { title, summary } }) => {
  const { t } = useTranslation();
  return (
    <>
      <Heading title={t('shared.userTitle')} subtitle={t('shared.userSubtitle')} />
      <div
        role="note"
        className="rounded-xl border-2 border-yellow-500 bg-yellow-950/40 p-4 text-sm font-bold text-yellow-100 leading-relaxed"
      >
        {t('shared.notice')}
      </div>
      <blockquote className="rounded-xl border border-slate-700 bg-slate-950 p-5 text-slate-200 break-words space-y-2">
        <p className="font-bold text-white">{title}</p>
        <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">{summary}</p>
      </blockquote>
      <p className="text-xs font-mono text-slate-400">{t('shared.noticeEnd')}</p>
    </>
  );
};

const Content: React.FC<{ content: SharedContent }> = ({ content }) => {
  switch (content.kind) {
    case 'catalog': return <CatalogEntry content={content} />;
    case 'retired': return <RetiredEntry id={content.id} title={content.title} />;
    case 'user': return <ForeignText content={content} />;
  }
};

export const SharedView: React.FC = () => {
  const { search } = useLocation();
  const content = useMemo(() => {
    const payload = parseShareLink(search);
    return payload && resolveShared(payload);
  }, [search]);

  return (
    <PageFrame>
      <div className="max-w-3xl mx-auto space-y-4">
        {content ? (
          <>
            <Content content={content} />
            <div className="pt-4">
              <HomeLink />
            </div>
          </>
        ) : <InvalidLink />}
      </div>
    </PageFrame>
  );
};

export default SharedView;
