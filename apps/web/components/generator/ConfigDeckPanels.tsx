import React, { useState } from 'react';
import {
  Activity,
  BookMarked,
  Check,
  Compass,
  Cpu,
  Database,
  Dna,
  FlaskConical,
  GitBranch,
  History,
  Layers,
  Network,
  Newspaper,
  Orbit,
  Scale,
  ScrollText,
  Telescope,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SATIRE_FORMATS, type SatireFormat } from '../../store/slices/satireSlice';
import {
  ARCHETYPE_EXAMPLE_SUBJECTS,
  SATIRE_SUBJECT_GROUPS,
  SATIRE_SUBJECT_META,
  type SatireArchetypeId,
  type SatireSubjectGroupId,
  type SatireSubjectId,
} from '../../utils/satireCatalog';

const SUBJECT_ICONS: Readonly<Record<SatireSubjectId, LucideIcon>> = {
  STRATIGRAPHY: Layers,
  PALIMPSEST: ScrollText,
  ORBITAL_ARCHIVE: Orbit,
  OBSERVATORY_LOG: Telescope,
  CHRONOLOGY_GAP: History,
  LAB_NOTEBOOK: FlaskConical,
  SYNTHETIC_INDEX: BookMarked,
  ALGO_TAXONOMY: Cpu,
  COSMOGRAPHY: Compass,
  RITUAL_CIPHER: GitBranch,
  PHANTOM_INSTITUTE: Scale,
  GRID_ANOMALY: Network,
};

export interface SelectableArchetype {
  readonly id: SatireArchetypeId;
  readonly label: string;
  readonly desc: string;
}

interface SubjectCatalogPickerProps {
  readonly selected: SatireSubjectId;
  readonly onChange: (id: SatireSubjectId) => void;
}

/**
 * Categorized fictional research-object selector (#371, #372).
 * Uses wrapping domain filter chips so 12 curated premises stay scannable without flat-grid clutter or clipped text.
 */
export const SubjectCatalogPicker: React.FC<SubjectCatalogPickerProps> = ({ selected, onChange }) => {
  const { t } = useTranslation();
  const [activeGroup, setActiveGroup] = useState<'ALL' | SatireSubjectGroupId>('ALL');

  const visibleSubjects = activeGroup === 'ALL'
    ? SATIRE_SUBJECT_META
    : SATIRE_SUBJECT_META.filter((item) => item.group === activeGroup);

  const selectedLabel = t(`satire.subjects.${selected}.label`);
  const selectedPremise = t(`satire.subjects.${selected}.premise`);

  return (
    <section
      aria-labelledby="satire-subject-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/55 p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="satire-subject-heading"
          className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-slate-300 uppercase"
        >
          <Database size={13} aria-hidden="true" className="text-accent-cyan" />
          {t('satire.params.subject')}
        </h2>
        <span className="font-mono text-[11px] text-accent-cyan">
          {selectedLabel}
        </span>
      </div>

      {/* Domain filter chips — wrap cleanly so all 6 domains remain scannable without cut-off edges */}
      <div
        role="group"
        aria-label={t('satire.ui.groupFilterLabel')}
        className="mb-3 flex flex-wrap gap-1.5"
      >
        <button
          type="button"
          aria-pressed={activeGroup === 'ALL'}
          onClick={() => setActiveGroup('ALL')}
          className={`min-h-11 shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
            activeGroup === 'ALL'
              ? 'border-accent-cyan bg-accent-cyan/15 text-white'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          {t('satire.ui.allGroups')}
        </button>
        {SATIRE_SUBJECT_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            aria-pressed={activeGroup === group}
            onClick={() => setActiveGroup(group)}
            className={`min-h-11 shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
              activeGroup === group
                ? 'border-accent-cyan bg-accent-cyan/15 text-white'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {t(`satire.subjectGroups.${group}`)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {visibleSubjects.map(({ id }) => {
          const Icon = SUBJECT_ICONS[id];
          const isSelected = selected === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(id)}
              className={`group relative flex min-h-11 min-w-0 flex-col justify-start rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                isSelected
                  ? 'border-accent-cyan bg-accent-cyan/10 text-white'
                  : 'border-slate-700/90 bg-slate-950/90 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              <div className="flex min-w-0 w-full items-start justify-between gap-2">
                <span className="flex min-w-0 items-start gap-2 text-xs leading-snug font-bold">
                  <Icon
                    size={14}
                    aria-hidden="true"
                    className={`mt-0.5 shrink-0 ${isSelected ? 'text-accent-cyan' : 'text-slate-400 group-hover:text-slate-200'}`}
                  />
                  <span className="min-w-0 break-words hyphens-auto">{t(`satire.subjects.${id}.label`)}</span>
                </span>
                {isSelected && <Check size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-cyan" />}
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400 break-words">
                {t(`satire.subjects.${id}.premise`)}
              </p>
            </button>
          );
        })}
      </div>

      <p className="mt-3 rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-[11px] leading-relaxed text-slate-300">
        <span className="font-mono text-[10px] font-bold tracking-wider text-accent-purple uppercase">
          {t('satire.ui.selectedTarget')}:
        </span>{' '}
        {selectedPremise}
      </p>
    </section>
  );
};

interface ArchetypePickerProps {
  readonly archetypes: readonly SelectableArchetype[];
  readonly selected: SatireArchetypeId;
  readonly onChange: (id: SatireArchetypeId) => void;
  readonly onSelectExampleSubject: (id: SatireSubjectId) => void;
}

/**
 * Full-width scalable archetype picker (#371, #372).
 * Displays all 8 archetypes without truncating descriptions and offers one-click compatible fictional examples.
 */
export const ArchetypePicker: React.FC<ArchetypePickerProps> = ({
  archetypes,
  selected,
  onChange,
  onSelectExampleSubject,
}) => {
  const { t } = useTranslation();
  const exampleSubjects = ARCHETYPE_EXAMPLE_SUBJECTS[selected];

  return (
    <section
      aria-labelledby="satire-archetype-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/55 p-4"
    >
      <h2
        id="satire-archetype-heading"
        className="mb-3 flex items-center gap-2 text-[11px] font-bold tracking-widest text-slate-300 uppercase"
      >
        <Dna size={13} aria-hidden="true" className="text-accent-cyan" />
        {t('satire.params.archetype')}
      </h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {archetypes.map((opt) => {
          const isSelected = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(opt.id)}
              className={`group relative flex min-h-11 min-w-0 flex-col justify-start rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                isSelected
                  ? 'border-accent-cyan bg-accent-cyan/10 text-white'
                  : 'border-slate-700/90 bg-slate-950/90 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              <div className="flex min-w-0 w-full items-start justify-between gap-2">
                <span className="min-w-0 text-xs leading-snug font-bold break-words hyphens-auto">{opt.label}</span>
                {isSelected && <Check size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-cyan" />}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400 break-words">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-[11px]">
        <span className="font-mono text-[10px] font-bold tracking-wider text-accent-purple uppercase">
          {t('satire.ui.examplePremises')}:
        </span>
        {exampleSubjects.map((subjectId) => (
          <button
            key={subjectId}
            type="button"
            onClick={() => onSelectExampleSubject(subjectId)}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-accent-cyan hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            {t(`satire.subjects.${subjectId}.label`)}
          </button>
        ))}
      </div>
    </section>
  );
};

interface ParanoiaSliderProps {
  readonly paranoia: number;
  readonly onChange: (value: number) => void;
}

/** Preserves the owner-approved Reality Distortion slider (1–100, glitch shadow, humorous anchors) (#371). */
export const ParanoiaSlider: React.FC<ParanoiaSliderProps> = ({ paranoia, onChange }) => {
  const { t } = useTranslation();
  const glitchIntensity = (paranoia / 100) * 5;
  const glitchX = ((paranoia * 7) % 10) / 2;
  const glitchY = ((paranoia * 11) % 10) / 2;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/55 p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <label
          htmlFor="paranoia-slider"
          className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-slate-300 uppercase"
        >
          <Activity size={13} aria-hidden="true" className={paranoia > 80 ? 'animate-pulse text-red-400' : 'text-slate-400'} />
          {t('satire.params.paranoia')}
        </label>
        <div
          className={`font-mono text-xl font-black ${paranoia > 80 ? 'text-red-400' : 'text-accent-cyan'}`}
          style={{ textShadow: `${glitchX * glitchIntensity}px ${glitchY * glitchIntensity}px 0px rgba(255,0,255,0.45)` }}
        >
          {paranoia}%
        </div>
      </div>

      <input
        id="paranoia-slider"
        type="range"
        min="1"
        max="100"
        value={paranoia}
        aria-valuetext={`${paranoia}%`}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-accent-cyan"
      />

      <div className="mt-2.5 flex justify-between font-mono text-[10px] text-slate-400 uppercase">
        <span>{t('satire.ui.rational')}</span>
        <span>{t('satire.ui.skeptical')}</span>
        <span className="font-bold text-red-400">{t('satire.ui.unhinged')}</span>
      </div>
    </div>
  );
};

interface FormatSelectorProps {
  readonly format: SatireFormat;
  readonly onChange: (format: SatireFormat) => void;
}

/** Preserves the four owner-approved artifact formats with generous padding so German labels never clip (#371). */
export const FormatSelector: React.FC<FormatSelectorProps> = ({ format, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/55 p-4">
      <div className="mb-3 flex items-center gap-2 text-[11px] font-bold tracking-widest text-slate-300 uppercase">
        <Newspaper size={13} aria-hidden="true" className="text-accent-cyan" /> {t('satire.ui.outputFormat')}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SATIRE_FORMATS.map((fmt) => (
          <button
            key={fmt}
            type="button"
            aria-pressed={format === fmt}
            onClick={() => onChange(fmt)}
            className={`min-h-11 rounded-lg border px-3 py-2 text-center text-[11px] leading-tight font-bold tracking-wide break-words uppercase transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
              format === fmt
                ? 'border-white bg-white text-black shadow-[0_0_10px_rgba(255,255,255,0.28)]'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {t(`satire.formats.${fmt.toLowerCase()}`)}
          </button>
        ))}
      </div>
    </div>
  );
};
