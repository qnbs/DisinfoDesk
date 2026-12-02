import React, { useState } from 'react';
import { BookOpen, ChevronDown, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SatireParams } from '../../types';
import type { SatireFormat } from '../../store/slices/satireSlice';

type ParanoiaTier = 'low' | 'mid' | 'high';
type ArchetypeKey = 'ANCIENT' | 'CYBER' | 'GOV' | 'BIO';

const KNOWN_ARCHETYPES: readonly ArchetypeKey[] = ['ANCIENT', 'CYBER', 'GOV', 'BIO'];

function resolveTier(paranoia: number): ParanoiaTier {
  if (paranoia <= 35) return 'low';
  if (paranoia <= 75) return 'mid';
  return 'high';
}

function resolveArchetype(value: string): ArchetypeKey | null {
  return (KNOWN_ARCHETYPES as readonly string[]).includes(value) ? (value as ArchetypeKey) : null;
}

interface RhetoricBreakdownProps {
  readonly format: SatireFormat;
  readonly params: SatireParams | null;
}

/**
 * Deterministic media-literacy breakdown (#372).
 * Maps the displayed artifact's frozen format, archetype, and distortion tier to concrete
 * rhetorical and framing devices without fabricating forensic AI claims or guessing missing legacy params.
 */
export const RhetoricBreakdown: React.FC<RhetoricBreakdownProps> = ({ format, params }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);

  const archetype = params ? resolveArchetype(params.archetype) : null;
  const tier = params && Number.isFinite(params.paranoia) ? resolveTier(params.paranoia) : null;
  const formatKey = format.toLowerCase();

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
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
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
        <div id="rhetoric-breakdown-panel" className="mt-3 space-y-3 border-t border-slate-800 pt-3">
          <p className="text-xs leading-relaxed text-slate-300">
            {t('satire.literacy.intro')}
          </p>
          <ul className="space-y-3">
            {devices.map((device) => (
              <li
                key={device.id}
                className="rounded-lg border border-slate-800/90 bg-slate-950/75 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold tracking-widest text-accent-purple uppercase">
                    {device.category}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-bold text-white">{device.title}</h3>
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
      )}
    </section>
  );
};
