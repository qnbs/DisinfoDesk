import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ExternalLink, Eye, ScanText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SatireParams } from '../../types';
import type { SatireFormat } from '../../store/slices/satireSlice';
import {
  isKnownArchetype,
  MEDIA_LITERACY_REFERENCES,
  observeTextSignals,
} from '../../utils/satireCatalog';

type ParanoiaTier = 'low' | 'mid' | 'high';

function resolveTier(paranoia: number): ParanoiaTier {
  if (paranoia <= 35) return 'low';
  if (paranoia <= 75) return 'mid';
  return 'high';
}

interface RhetoricBreakdownProps {
  readonly format: SatireFormat;
  readonly params: SatireParams | null;
  readonly title?: string;
  readonly content?: string;
}

/**
 * Deterministic media-literacy debrief (#372).
 * Separates parameter-derived framing explanations from simple rule-based surface observations
 * of the displayed text, distinguishes fixed offline specimens from provider generations, and
 * cites independently verifiable media-literacy references.
 */
export const RhetoricBreakdown: React.FC<RhetoricBreakdownProps> = ({
  format,
  params,
  title = '',
  content = '',
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);

  const archetype = params && isKnownArchetype(params.archetype) ? params.archetype : null;
  const tier = params && Number.isFinite(params.paranoia) ? resolveTier(params.paranoia) : null;
  const formatKey = format.toLowerCase();
  const origin = params?.origin;

  const observedSignals = useMemo(
    () => (title || content ? observeTextSignals(title, content) : []),
    [title, content],
  );

  const devices = [
    {
      id: 'format',
      category: t('satire.literacy.categories.format'),
      title: t(`satire.literacy.formats.${formatKey}.title`),
      mechanism: t(`satire.literacy.formats.${formatKey}.mechanism`),
      spotCue: t(`satire.literacy.formats.${formatKey}.spot`),
    },
    ...(archetype
      ? [{
          id: 'archetype',
          category: t('satire.literacy.categories.archetype'),
          title: t(`satire.literacy.archetypes.${archetype}.title`),
          mechanism: t(`satire.literacy.archetypes.${archetype}.mechanism`),
          spotCue: t(`satire.literacy.archetypes.${archetype}.spot`),
        }]
      : []),
    ...(tier
      ? [{
          id: 'intensity',
          category: t('satire.literacy.categories.intensity'),
          title: t(`satire.literacy.tiers.${tier}.title`),
          mechanism: t(`satire.literacy.tiers.${tier}.mechanism`),
          spotCue: t(`satire.literacy.tiers.${tier}.spot`),
        }]
      : []),
  ];

  return (
    <section
      aria-labelledby="rhetoric-breakdown-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? 'rhetoric-breakdown-panel' : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <span id="rhetoric-breakdown-heading" className="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-accent-cyan uppercase">
          <BookOpen size={15} aria-hidden="true" />
          {t('satire.literacy.heading')}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id="rhetoric-breakdown-panel" className="mt-3 space-y-5 border-t border-slate-800 pt-4">
          <div className="space-y-2">
            <p className="text-xs leading-relaxed text-slate-300">
              {t('satire.literacy.intro')}
            </p>
            {origin && (
              <p className="rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
                {origin === 'specimen' ? t('satire.literacy.specimenNote') : t('satire.literacy.providerNote')}
              </p>
            )}
          </div>

          {/* Part 1: Selected-parameter framing explanations */}
          <div className="space-y-2.5">
            <h3 className="font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
              {t('satire.literacy.parametersHeading')}
            </h3>
            <ul className="space-y-3">
              {devices.map((device) => (
                <li
                  key={device.id}
                  className="rounded-lg border border-slate-800/90 bg-slate-950/75 p-3"
                >
                  <span className="font-mono text-[10px] font-bold tracking-widest text-accent-purple uppercase">
                    {device.category}
                  </span>
                  <h4 className="mt-1 text-sm font-bold text-white">{device.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{device.mechanism}</p>
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-300">
                    <Eye size={13} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>
                      <strong className="font-semibold">{t('satire.literacy.spotLabel')}:</strong> {device.spotCue}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Part 2: Rule-based surface observations of the actual displayed text */}
          {(title || content) && (
            <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
                <ScanText size={13} aria-hidden="true" className="text-accent-cyan" />
                <h3>{t('satire.literacy.textSignals.heading')}</h3>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-400">
                {t('satire.literacy.textSignals.intro')}
              </p>
              {observedSignals.length === 0 ? (
                <p className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 text-xs text-slate-300">
                  {t('satire.literacy.textSignals.noneDetected')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {observedSignals.map((signalId) => (
                    <li
                      key={signalId}
                      className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3"
                    >
                      <p className="text-xs font-bold text-white">
                        {t(`satire.literacy.textSignals.items.${signalId}.label`)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {t(`satire.literacy.textSignals.items.${signalId}.detail`)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Part 3: Independently verifiable educational media-literacy references */}
          <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
            <h3 className="font-mono text-[11px] font-bold tracking-wider text-slate-200 uppercase">
              {t('satire.literacy.references.heading')}
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {t('satire.literacy.references.intro')}
            </p>
            <ul className="space-y-2">
              {MEDIA_LITERACY_REFERENCES.map((ref) => (
                <li
                  key={ref.id}
                  className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 text-xs"
                >
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-1.5 font-semibold text-accent-cyan underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
                  >
                    <span>{ref.citation}</span>
                    <ExternalLink size={12} aria-hidden="true" className="mt-0.5 shrink-0" />
                  </a>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {t(`satire.literacy.references.items.${ref.id}`)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};
