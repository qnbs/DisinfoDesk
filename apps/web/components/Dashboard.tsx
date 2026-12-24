import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardList, History, Radar, Terminal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { SOURCED_ENTRY_IDS } from '@/data/sourcedEntries';
import { dbService } from '@/services/dbService';
import { useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import type { StoredAnalysis, StoredMediaAnalysis, Theory } from '../types';
import { mediaPath, theoryPath } from '../utils/analysisLinks';
import { toLocaleTag } from '../utils/localizedContent';
import { BackupReminder } from './dashboard/BackupReminder';
import { CatalogTicker } from './dashboard/CatalogTicker';
import { tiersOf } from './dashboard/catalog';
import { CommandDeck } from './dashboard/CommandDeck';
import { ConsolePanel } from './dashboard/ConsolePanel';
import { CategoryBars, GlobeCard, SeverityGauge } from './dashboard/SituationPanels';
import { StatusStrip } from './dashboard/StatusStrip';
import { PageFrame, PageHeader } from './ui/Common';

const RECENT_LIMIT = 5;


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
    <ConsolePanel title={t('dashboard.recent.title')} Icon={History} delay={500}>
      {items === undefined && <p className="text-slate-300">{t('dashboard.recent.unavailable')}</p>}
      {items?.length === 0 && <p className="text-slate-300">{t('dashboard.recent.empty')}</p>}
      {items && items.length > 0 && (
        <ul className="divide-y divide-slate-800">
          {items.map(({ id, title, timestamp, to }) => (
            <li key={id} className="flex items-baseline justify-between gap-4 py-2.5">
              <Link to={to} className="text-slate-100 transition-colors hover:text-accent-cyan">{title}</Link>
              <time dateTime={new Date(timestamp).toISOString()} className="shrink-0 font-mono text-xs tabular-nums text-slate-400">{date.format(timestamp)}</time>
            </li>
          ))}
        </ul>
      )}
      <BackupReminder />
    </ConsolePanel>
  );
};

/** What the collection contains and what it lacks, counted from the data. */
const Content: React.FC<{ theories: readonly Theory[] }> = ({ theories }) => {
  const { t } = useTranslation();
  const facts = [
    ['entries', theories.length],
    ['references', theories.filter(({ id, references }) => references ? references.length > 0 : SOURCED_ENTRY_IDS.has(id)).length],
    ['reviewed', t('dashboard.content.none')],
  ] as const;

  return (
    <ConsolePanel title={t('dashboard.content.title')} Icon={ClipboardList} accent="text-amber-300" delay={600}>
      <dl className="space-y-2">
        {facts.map(([key, value]) => (
          <div key={key} className="flex justify-between gap-4">
            <dt className="text-slate-300">{t(`dashboard.content.${key}`)}</dt>
            <dd className="font-mono font-semibold tabular-nums text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-relaxed text-slate-400">{t('dashboard.content.limits')}</p>
    </ConsolePanel>
  );
};

/**
 * The situation report of the original console (#302), with real data only: the catalog as a sphere, its levels and
 * categories, the state of the app, the command deck, your latest analyses and what the content lacks.
 */
export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const theories = useAppSelector(selectAllTheories);
  const catalog = useMemo(() => theories.filter(({ isUserCreated }) => !isUserCreated), [theories]);
  const tiers = useMemo(() => tiersOf(catalog), [catalog]);
  return (
    <PageFrame>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} icon={Radar} />
      <div className="space-y-6">
        {/* Three columns only where the side panels have room; below that the globe takes the full width. */}
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <GlobeCard theories={catalog} />
          <SeverityGauge tiers={tiers} />
          <CategoryBars theories={catalog} />
        </div>
        <StatusStrip entries={catalog.length} />
        <ConsolePanel title={t('dashboard.deck.title')} Icon={Terminal} delay={400}>
          <CommandDeck />
        </ConsolePanel>
        <div className="grid gap-6 lg:grid-cols-2">
          <Recent />
          <Content theories={catalog} />
        </div>
      </div>
      <CatalogTicker theories={catalog} />
    </PageFrame>
  );
};

export default Dashboard;
