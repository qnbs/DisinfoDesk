import React, { useMemo, useState } from 'react';
import { MessageSquare, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { injectChatContext } from '../store/slices/uiSlice';
import { DangerLevel, DangerLevelEn, type Language, type Theory } from '../types';
import { PageFrame, PageHeader } from './ui/Common';

/** The two highest levels, by the names that the data of each language uses. */
const LEVELS: Record<Language, readonly string[]> = {
  de: [DangerLevel.EXTREME, DangerLevel.HIGH],
  en: [DangerLevelEn.EXTREME, DangerLevelEn.HIGH],
};

const Entry: React.FC<{ theory: Theory }> = ({ theory: { id, title, shortDescription, category, dangerLevel } }) => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const ask = () => {
    dispatch(injectChatContext({ contextId: id, initialMessage: t('dangerPage.question', { title }) }));
    navigate('/chat');
  };

  return (
    <li className="py-5">
      <Link to={`/archive/${id}`} className="text-lg font-medium text-white hover:text-accent-cyan">{title}</Link>
      <p className="mt-0.5 text-sm text-slate-400">{category} · {dangerLevel}</p>
      <p className="mt-2 max-w-prose leading-relaxed text-slate-300">{shortDescription}</p>
      <button
        type="button"
        onClick={ask}
        aria-label={`${t('dangerPage.ask')}: ${title}`}
        className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-accent-cyan hover:underline"
      >
        <MessageSquare size={16} aria-hidden="true" /> {t('dangerPage.ask')}
      </button>
    </li>
  );
};

/** Entries that the collection classifies as consequential. Sorted by title: there is no measure to rank them by. */
export const DangerousNarratives: React.FC = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const theories = useAppSelector(selectAllTheories);
  const [level, setLevel] = useState('');
  const levels = LEVELS[language];

  const entries = useMemo(() => {
    const shown = levels.includes(level) ? [level] : levels;
    const { compare } = new Intl.Collator(language);
    return theories.filter(({ dangerLevel }) => shown.includes(dangerLevel)).sort((a, b) => compare(a.title, b.title));
  }, [theories, levels, level, language]);

  return (
    <PageFrame>
      <PageHeader title={t('dangerPage.title')} subtitle={t('dangerPage.subtitle')} icon={ShieldAlert} />
      <div className="max-w-4xl">
        <p role="note" className="rounded-lg border border-slate-700 p-4 text-sm leading-relaxed text-slate-300">{t('dangerPage.limits')}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-400">{t('dangerPage.count', { count: entries.length })}</p>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            {t('dangerPage.filter')}
            <select value={levels.includes(level) ? level : ''} onChange={(event) => setLevel(event.target.value)} className="min-h-11 rounded-lg border border-slate-700 bg-slate-900 px-3 text-white">
              <option value="">{t('dangerPage.all')}</option>
              {levels.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <ul className="divide-y divide-slate-800">
          {entries.map((theory) => <Entry key={theory.id} theory={theory} />)}
        </ul>
      </div>
    </PageFrame>
  );
};

export default DangerousNarratives;
