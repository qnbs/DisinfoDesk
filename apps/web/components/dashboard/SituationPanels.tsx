import React, { useEffect, useId, useState } from 'react';
import { BarChart3, Gauge, Orbit } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Theory } from '../../types';
import { CatalogSphere } from './CatalogSphere';
import { ConsolePanel } from './ConsolePanel';
import { TIER_COLOR, TIERS, countCategories, countTiers, tierName, type Tier } from './catalog';

/** False on the first paint and true right after, so that bars and arcs grow into place (instantly with reduced motion). */
function useArrived(): boolean {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const request = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(request);
  }, []);
  return arrived;
}

export const SphereCard: React.FC<{ tiers: readonly Tier[] }> = ({ tiers }) => {
  const { t, i18n } = useTranslation();
  const counts = countTiers(tiers);
  return (
    <ConsolePanel
      title={t('dashboard.sphere.title')}
      Icon={Orbit}
      className="md:col-span-2 xl:row-span-2"
      delay={100}
      aside={<span className="font-mono text-[11px] text-slate-400">{t('dashboard.status.entries', { count: tiers.length })}</span>}
    >
      <div className="relative h-72 sm:h-96 lg:h-[26rem]">
        <CatalogSphere entries={tiers} label={t('dashboard.sphere.label', { count: tiers.length })} />
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-wider uppercase">
        {TIERS.map((tier) => (
          <li key={tier} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: TIER_COLOR[tier], boxShadow: `0 0 8px ${TIER_COLOR[tier]}` }} />
            <span className="text-slate-300">{tierName(tier, i18n.language)}</span>
            <span className="font-semibold" style={{ color: TIER_COLOR[tier] }}>{counts[tier]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-slate-400">{t('dashboard.sphere.note')}</p>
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
              <stop offset="0%" stopColor={TIER_COLOR.medium} />
              <stop offset="100%" stopColor={TIER_COLOR.extreme} />
            </linearGradient>
          </defs>
          <path d={ARC} fill="none" stroke="rgb(30 41 59)" strokeWidth="9" strokeLinecap="round" />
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
