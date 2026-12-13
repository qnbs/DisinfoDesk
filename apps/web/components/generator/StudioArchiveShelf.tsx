import React, { useMemo, useState } from 'react';
import { Archive, ChevronDown, FolderOpen, Sparkles, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { StoredSatire } from '../../types';
import { isSatireFormat, SATIRE_FORMATS, type SatireFormat } from '../../store/slices/satireSlice';
import {
  resolveSatireArchetypeLabel,
  resolveSatireOriginLabel,
  resolveSatireSubjectLabel,
} from '../../utils/satireCatalog';
import { SECTION_HAIRLINE_CLASSES, SECTION_SURFACE_CLASS, type SectionAccent } from '../ui/Common';
import { CURATED_SPECIMENS, type CuratedSpecimenId } from './satireSpecimens';

type FormatFilter = 'ALL' | SatireFormat;

const VAULT_SHELF_BATCH_SIZE = 12;

interface CollapsibleShelfProps {
  readonly headingId: string;
  readonly panelId: string;
  readonly title: string;
  readonly count: number;
  readonly icon: LucideIcon;
  readonly accent?: SectionAccent;
  readonly accentClass: string;
  readonly badgeClass: string;
  readonly children: React.ReactNode;
}

const CollapsibleShelf: React.FC<CollapsibleShelfProps> = ({
  headingId,
  panelId,
  title,
  count,
  icon: Icon,
  accent = 'cyan',
  accentClass,
  badgeClass,
  children,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby={headingId} className={`${SECTION_SURFACE_CLASS} p-4`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${SECTION_HAIRLINE_CLASSES[accent]}`}
      />
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <span
          id={headingId}
          className={`flex flex-wrap items-center gap-2 font-mono text-xs font-bold tracking-wider uppercase ${accentClass}`}
        >
          <Icon size={14} aria-hidden="true" />
          <span>{title}</span>
          <span className={`rounded-full border px-2 py-0.5 text-[10px] text-slate-200 ${badgeClass}`}>
            {count}
          </span>
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-slate-400 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={panelId} className="mt-3 space-y-3 border-t border-slate-800 pt-3">
          {children}
        </div>
      )}
    </section>
  );
};

interface SpecimenGalleryPanelProps {
  readonly isFabricating: boolean;
  readonly onSelectSpecimen: (id: CuratedSpecimenId) => void;
}

const SpecimenGalleryPanel: React.FC<SpecimenGalleryPanelProps> = ({
  isFabricating,
  onSelectSpecimen,
}) => {
  const { t } = useTranslation();
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');

  const visibleSpecimens = useMemo(
    () =>
      formatFilter === 'ALL'
        ? CURATED_SPECIMENS
        : CURATED_SPECIMENS.filter((item) => item.format === formatFilter),
    [formatFilter],
  );

  return (
    <CollapsibleShelf
      headingId="satire-specimen-gallery-heading"
      panelId="satire-specimen-gallery-panel"
      title={t('satire.ui.specimenGallery')}
      count={CURATED_SPECIMENS.length}
      icon={Sparkles}
      accentClass="text-accent-purple"
      badgeClass="border-accent-purple/30 bg-accent-purple/10"
    >
      <p className="text-xs leading-relaxed text-slate-300">
        {t('satire.ui.specimenGalleryHint')}
      </p>

      <div
        role="group"
        aria-label={t('satire.ui.specimenFormatFilterLabel')}
        className="flex flex-wrap gap-1.5"
      >
        <button
          type="button"
          aria-pressed={formatFilter === 'ALL'}
          onClick={() => setFormatFilter('ALL')}
          className={`min-h-11 rounded-lg border px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
            formatFilter === 'ALL'
              ? 'border-accent-purple bg-accent-purple/15 text-white'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          {t('satire.ui.allFormats')}
        </button>
        {SATIRE_FORMATS.map((fmt) => (
          <button
            key={fmt}
            type="button"
            aria-pressed={formatFilter === fmt}
            onClick={() => setFormatFilter(fmt)}
            className={`min-h-11 rounded-lg border px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
              formatFilter === fmt
                ? 'border-accent-purple bg-accent-purple/15 text-white'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {t(`satire.formats.${fmt.toLowerCase()}`)}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleSpecimens.map((specimen) => (
          <li key={specimen.id} className="min-w-0">
            <button
              type="button"
              disabled={isFabricating}
              onClick={() => onSelectSpecimen(specimen.id)}
              className="flex min-h-11 w-full flex-col gap-1 rounded-lg border border-slate-800 bg-slate-950/75 p-3 text-left transition-colors hover:border-accent-purple/60 hover:bg-slate-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] tracking-wider uppercase">
                <span className="rounded border border-accent-purple/30 bg-accent-purple/10 px-1.5 py-0.5 text-accent-purple">
                  {t(`satire.formats.${specimen.format.toLowerCase()}`)}
                </span>
                <span className="text-slate-400">
                  {resolveSatireArchetypeLabel(specimen.params.archetype, t)}
                </span>
              </div>
              <span className="break-words text-xs font-semibold text-white">
                {t(`${specimen.localeKey}.title`)}
              </span>
              <span className="text-[11px] text-slate-400">
                {resolveSatireSubjectLabel(specimen.params.subject, t)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </CollapsibleShelf>
  );
};

interface SavedSatireRowProps {
  readonly record: StoredSatire;
  readonly isFabricating: boolean;
  readonly onReopen: (record: StoredSatire) => void;
}

const SavedSatireRow: React.FC<SavedSatireRowProps> = ({ record, isFabricating, onReopen }) => {
  const { t } = useTranslation();
  const subjectLabel = record.params?.subject
    ? resolveSatireSubjectLabel(record.params.subject, t)
    : t('satire.ui.legacyRecord');
  const originLabel = resolveSatireOriginLabel(record.params?.origin, t) ?? t('satire.ui.legacyRecord');
  const formatKey = (isSatireFormat(record.params?.format) ? record.params.format : 'LEAK').toLowerCase();

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-950/75 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase">
          <span className="rounded border border-accent-cyan/30 bg-accent-cyan/10 px-1.5 py-0.5 text-accent-cyan">
            {t(`satire.formats.${formatKey}`)}
          </span>
          <span className="text-slate-400">{originLabel}</span>
        </div>
        <p className="break-words text-xs font-semibold text-white">{record.title}</p>
        <p className="text-[11px] text-slate-400">{subjectLabel}</p>
      </div>
      <button
        type="button"
        disabled={isFabricating}
        onClick={() => onReopen(record)}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-accent-cyan hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <FolderOpen size={14} aria-hidden="true" />
        <span>{t('satire.ui.reopenFromVault')}</span>
      </button>
    </li>
  );
};

interface VaultReopenPanelProps {
  readonly savedRecords: readonly StoredSatire[];
  readonly isFabricating: boolean;
  readonly onReopen: (record: StoredSatire) => void;
}

const VaultReopenPanel: React.FC<VaultReopenPanelProps> = ({
  savedRecords,
  isFabricating,
  onReopen,
}) => {
  const { t } = useTranslation();
  const [visibleCount, setVisibleCount] = useState(VAULT_SHELF_BATCH_SIZE);
  const visibleRecords = savedRecords.slice(0, visibleCount);
  const remainingCount = Math.max(0, savedRecords.length - visibleRecords.length);

  return (
    <CollapsibleShelf
      headingId="satire-vault-archive-heading"
      panelId="satire-vault-archive-panel"
      title={t('satire.ui.vaultArchive')}
      count={savedRecords.length}
      icon={Archive}
      accentClass="text-accent-cyan"
      badgeClass="border-accent-cyan/30 bg-accent-cyan/10"
    >
      {savedRecords.length === 0 ? (
        <p className="text-xs text-slate-400">{t('satire.ui.vaultEmpty')}</p>
      ) : (
        <>
          <ul className="space-y-2">
            {visibleRecords.map((record) => (
              <SavedSatireRow
                key={record.id}
                record={record}
                isFabricating={isFabricating}
                onReopen={onReopen}
              />
            ))}
          </ul>
          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + VAULT_SHELF_BATCH_SIZE)}
              className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-accent-cyan hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              {t('satire.ui.showMoreSaved', { remaining: remainingCount })}
            </button>
          )}
        </>
      )}
    </CollapsibleShelf>
  );
};

interface StudioArchiveShelfProps {
  readonly savedRecords: readonly StoredSatire[];
  readonly isFabricating: boolean;
  readonly onSelectSpecimen: (id: CuratedSpecimenId) => void;
  readonly onReopenSaved: (record: StoredSatire) => void;
}

/**
 * Collapsible studio shelves for browsing all 8 curated offline fictional specimens and reopening
 * saved Vault satires (including legacy records) without network requests (#371, #372).
 */
export const StudioArchiveShelf: React.FC<StudioArchiveShelfProps> = ({
  savedRecords,
  isFabricating,
  onSelectSpecimen,
  onReopenSaved,
}) => (
  <div className="space-y-3">
    <SpecimenGalleryPanel isFabricating={isFabricating} onSelectSpecimen={onSelectSpecimen} />
    <VaultReopenPanel
      savedRecords={savedRecords}
      isFabricating={isFabricating}
      onReopen={onReopenSaved}
    />
  </div>
);
