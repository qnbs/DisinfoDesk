import React, { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { parseShareLink } from '@/services/shareService';
import { resolveShared, type SharedContent } from '@/services/shareSchema';
import { PageFrame, Card } from './ui/Common';

const HomeLink: React.FC = () => {
  const { t } = useTranslation();
  return <a href="#/" className="text-sm text-accent-cyan underline">{t('shared.home')}</a>;
};

const InvalidLink: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4" role="alert">
      <AlertTriangle size={48} className="text-red-500" aria-hidden="true" />
      <h1 className="text-xl font-bold text-white">{t('shared.invalidTitle')}</h1>
      <p className="text-slate-300 text-sm max-w-md">{t('shared.invalidText')}</p>
      <HomeLink />
    </div>
  );
};

/** Not PageHeader: that one adds a green status badge, which would look like approval, and cuts titles. */
const Heading: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <header className="mb-6">
    <h1 className="text-xl font-bold text-white break-words">{title}</h1>
    <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
  </header>
);

/** Text of the bundled archive. Nothing here comes from the link. */
const CatalogEntry: React.FC<{ content: Extract<SharedContent, { kind: 'catalog' }> }> = ({ content: { theory } }) => {
  const { t } = useTranslation();
  return (
    <>
      <Heading title={theory.title} subtitle={t('shared.catalogSubtitle')} />
      <Card className="p-4">
        <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">{theory.shortDescription}</p>
        <p className="mt-4 text-xs text-yellow-200">{t('shared.unreviewed')}</p>
        <a href={`#/archive/${theory.id}`} className="mt-4 inline-block text-sm text-accent-cyan underline">{t('shared.openInArchive')}</a>
      </Card>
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
      <div role="note" className="rounded-lg border-2 border-yellow-500 bg-yellow-950/40 p-4 text-sm font-bold text-yellow-100">
        {t('shared.notice')}
      </div>
      <blockquote className="rounded-lg border border-slate-700 bg-slate-950 p-4 text-slate-200 break-words">
        <p className="font-bold">{title}</p>
        <p className="mt-2 text-sm whitespace-pre-wrap">{summary}</p>
      </blockquote>
      <p className="text-xs text-slate-400">{t('shared.noticeEnd')}</p>
    </>
  );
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
        {content === null && <InvalidLink />}
        {content?.kind === 'catalog' && <CatalogEntry content={content} />}
        {content?.kind === 'user' && <ForeignText content={content} />}
        {content && <div className="mt-8"><HomeLink /></div>}
      </div>
    </PageFrame>
  );
};

export default SharedView;
