import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { BarChart3, Gauge, Globe2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { CATALOG_PLACES } from '../../data/places';
import type { Theory } from '../../types';
import { ConsolePanel } from './ConsolePanel';
import { EarthGlobe } from './EarthGlobe';
import { TIERS, countCategories, countTiers, globeEntries, tierName, type Tier } from './catalog';

/** False on the first paint and true right after, so that bars and arcs grow into place (instantly with reduced motion). */
function useArrived(): boolean {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const request = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(request);
  }, []);
  return arrived;
}

/** The card of an entry on the globe: title, place, year. */
const GlobeTip: React.FC<{ theory?: Theory; place: string }> = ({ theory, place }) => (
  <>
    <p className="font-display text-sm leading-snug font-bold text-white">{theory?.title}</p>
    <p className="mt-1 font-mono text-[11px] text-accent-cyan">
      {place}
      {theory?.originYear ? ` · ${theory.originYear}` : ''}
    </p>
  </>
);

export const GlobeCard: React.FC<{ theories: readonly Theory[] }> = ({ theories }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const language = i18n.language === 'en' ? 'en' : 'de';
  const entries = useMemo(() => globeEntries(theories), [theories]);
  const byId = useMemo(() => new Map(theories.map((theory) => [theory.id, theory])), [theories]);
  const relations = useMemo(() => new Map(theories.map(({ id, relatedIds }) => [id, relatedIds ?? []])), [theories]);
  const located = entries.filter(({ place }) => place).map(({ id }) => id);
  const counts = countTiers(entries.map(({ tier }) => tier));
  const placeOf = useCallback((id: string) => CATALOG_PLACES[id]?.name[language] ?? '', [language]);
  const renderTip = useCallback((id: string) => <GlobeTip theory={byId.get(id)} place={placeOf(id)} />, [byId, placeOf]);
  const open = useCallback((id: string) => navigate(`/archive/${id}`), [navigate]);
  return (
    <ConsolePanel
      title={t('dashboard.globe.title')}
      Icon={Globe2}
      className="md:col-span-2 xl:row-span-2"
      delay={100}
      aside={<span className="font-mono text-[11px] text-slate-400">{t('dashboard.status.entries', { count: entries.length })}</span>}
    >
      <div className="relative h-80 sm:h-[26rem] lg:h-[30rem]">
        <EarthGlobe
          entries={entries}
          relations={relations}
          label={t('dashboard.globe.label', { located: located.length, orbiting: entries.length - located.length })}
          renderTip={renderTip}
          onPick={open}
        />
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-wider uppercase">
        {TIERS.map((tier) => (
          <li key={tier} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: `var(--dd-tier-${tier})`, boxShadow: `0 0 8px var(--dd-tier-${tier})` }} />
            <span className="text-slate-300">{tierName(tier, language)}</span>
            <span className="font-semibold" style={{ color: `var(--dd-tier-${tier})` }}>{counts[tier]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 font-mono text-[11px] text-slate-300">
        {t('dashboard.globe.located', { count: located.length })} · {t('dashboard.globe.orbiting', { count: entries.length - located.length })}
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer font-mono text-[11px] tracking-wider text-accent-cyan uppercase outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan">
          {t('dashboard.globe.places', { count: located.length })}
        </summary>
        <ul className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
          {located.map((id) => (
            <li key={id}>
              <Link to={`/archive/${id}`} className="text-slate-200 transition-colors hover:text-accent-cyan">
                <span className="font-mono text-accent-cyan">{placeOf(id)}</span> · {byId.get(id)?.title}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      <p className="mt-3 text-xs leading-relaxed text-slate-400">{t('dashboard.globe.note')}</p>
    </ConsolePanel>
  );
};

/** Half a circle: its length is π times the radius. */
const ARC = 'M 8 62 A 52 52 0 0 1 112 62';
const ARC_LENGTH = Math.PI * 52;

/** The share of entries that the catalog rates dangerous or a threat to democracy, counted from the data. */
export const SeverityGauge: React.FC<{ tiers: readonly Tier[] }> = ({ tiers }) => {
  const { t } = useTranslation();
  const gradient = useId();
  const arrived = useArrived();
  const counts = countTiers(tiers);
  const severe = counts.high + counts.extreme;
  const share = tiers.length === 0 ? 0 : Math.round((severe / tiers.length) * 100);
  return (
    <ConsolePanel title={t('dashboard.gauge.title')} Icon={Gauge} accent="text-red-400" delay={200}>
      <div className="flex flex-wrap items-center gap-5">
        <svg viewBox="0 0 120 70" className="w-32 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id={gradient} x1="0" x2="1">
              <stop offset="0%" stopColor="var(--dd-tier-medium)" />
              <stop offset="100%" stopColor="var(--dd-tier-extreme)" />
            </linearGradient>
          </defs>
          <path d={ARC} fill="none" stroke="var(--dd-color-visual-track)" strokeWidth="9" strokeLinecap="round" />
          <path
            d={ARC}
            fill="none"
            stroke={`url(#${gradient})`}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={ARC_LENGTH * (1 - (arrived ? share : 0) / 100)}
            className="drop-shadow-[0_0_6px_rgba(248,113,113,0.6)] transition-[stroke-dashoffset] duration-1000 ease-out"
          />
        </svg>
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-display text-4xl font-bold text-white">{share} %</p>
          <p className="text-sm text-slate-300">{t('dashboard.gauge.caption', { severe, total: tiers.length })}</p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-400">{t('dashboard.gauge.note')}</p>
    </ConsolePanel>
  );
};

/** How many entries each category holds. */
export const CategoryBars: React.FC<{ theories: readonly Theory[] }> = ({ theories }) => {
  const { t } = useTranslation();
  const arrived = useArrived();
  const rows = countCategories(theories);
  const largest = rows[0]?.[1] ?? 1;
  return (
    <ConsolePanel title={t('dashboard.categories.title')} Icon={BarChart3} accent="text-accent-purple" delay={300}>
      <ul className="space-y-2.5">
        {rows.map(([category, count]) => (
          <li key={category}>
            <div className="mb-1 flex justify-between gap-3 text-xs">
              <span className="truncate text-slate-300">{category}</span>
              <span className="font-mono text-slate-100">{count}</span>
            </div>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent-cyan to-accent-purple shadow-[0_0_8px_rgba(6,182,212,0.5)] transition-[width] duration-1000 ease-out"
                style={{ width: `${arrived ? (count / largest) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </ConsolePanel>
  );
};
