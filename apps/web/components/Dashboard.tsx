import React, { useEffect, useId, useState } from 'react';
import { BookOpen, LayoutDashboard, MessageSquare, SearchCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { dbService } from '@/services/dbService';
import { useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import type { StoredAnalysis, StoredMediaAnalysis } from '../types';
import { mediaPath, theoryPath } from '../utils/analysisLinks';
import { toLocaleTag } from '../utils/localizedContent';
import { PageFrame, PageHeader } from './ui/Common';

const RECENT_LIMIT = 5;

const TASKS = [
  { id: 'check', to: '/factcheck', Icon: SearchCheck },
  { id: 'research', to: '/archive', Icon: BookOpen },
  { id: 'ask', to: '/chat', Icon: MessageSquare },
] as const;

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 md:p-6">
      <h2 id={id} className="mb-4 text-lg font-semibold text-white">{title}</h2>
      {children}
    </section>
  );
};

const Start: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Section title={t('dashboard.start.title')}>
      <div className="grid gap-3 md:grid-cols-3">
        {TASKS.map(({ id, to, Icon }) => (
          <Link key={id} to={to} className="flex gap-3 rounded-lg border border-slate-700 p-4 hover:border-accent-cyan">
            <Icon size={20} className="mt-0.5 shrink-0 text-accent-cyan" aria-hidden="true" />
            <span>
              <span className="block font-medium text-white">{t(`dashboard.start.${id}`)}</span>
              <span className="block text-sm text-slate-400">{t(`dashboard.start.${id}Text`)}</span>
            </span>
          </Link>
        ))}
      </div>
    </Section>
  );
};

interface RecentItem {
  id: string;
  title: string;
  timestamp: number;
  to: string;
}

/** Null until known; undefined if the storage cannot be read. */
function useRecentItems(): RecentItem[] | null | undefined {
  const [items, setItems] = useState<RecentItem[] | null | undefined>(null);
  useEffect(() => {
    const load = async () => {
      const [theories, media] = [await dbService.getAll<StoredAnalysis>('analyses'), await dbService.getAll<StoredMediaAnalysis>('media_analyses')];
      const all = [...theories.map((item) => ({ ...item, to: theoryPath(item) })), ...media.map((item) => ({ ...item, to: mediaPath(item) }))];
      setItems(all.sort((a, b) => b.timestamp - a.timestamp).slice(0, RECENT_LIMIT));
    };
    load().catch(() => setItems(undefined));
  }, []);
  return items;
}

const Recent: React.FC = () => {
  const { t, i18n } = useTranslation();
  const items = useRecentItems();
  const date = new Intl.DateTimeFormat(toLocaleTag(i18n.language === 'en' ? 'en' : 'de'), { dateStyle: 'medium' });

  return (
    <Section title={t('dashboard.recent.title')}>
      {items === undefined && <p className="text-slate-300">{t('dashboard.recent.unavailable')}</p>}
      {items?.length === 0 && <p className="text-slate-300">{t('dashboard.recent.empty')}</p>}
      {items && items.length > 0 && (
        <ul className="divide-y divide-slate-800">
          {items.map(({ id, title, timestamp, to }) => (
            <li key={id} className="flex items-baseline justify-between gap-4 py-2.5">
              <Link to={to} className="text-slate-100 hover:text-accent-cyan">{title}</Link>
              <time dateTime={new Date(timestamp).toISOString()} className="shrink-0 text-sm text-slate-400">{date.format(timestamp)}</time>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
};

/** What the collection contains and what it lacks, counted from the data. */
const Content: React.FC = () => {
  const { t } = useTranslation();
  const theories = useAppSelector(selectAllTheories).filter(({ isUserCreated }) => !isUserCreated);
  const facts = [
    ['entries', theories.length],
    ['references', theories.filter(({ references }) => references && references.length > 0).length],
    ['reviewed', t('dashboard.content.none')],
  ] as const;

  return (
    <Section title={t('dashboard.content.title')}>
      <dl className="space-y-2">
        {facts.map(([key, value]) => (
          <div key={key} className="flex justify-between gap-4">
            <dt className="text-slate-300">{t(`dashboard.content.${key}`)}</dt>
            <dd className="font-medium text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-relaxed text-slate-400">{t('dashboard.content.limits')}</p>
    </Section>
  );
};

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  return (
    <PageFrame>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} icon={LayoutDashboard} />
      <div className="space-y-6">
        <Start />
        <div className="grid gap-6 lg:grid-cols-2">
          <Recent />
          <Content />
        </div>
      </div>
    </PageFrame>
  );
};

export default Dashboard;
