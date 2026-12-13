import type { TFunction } from 'i18next';
import type { SatireParams, SatireResponse } from '../../types';
import type { SatireFormat } from '../../store/slices/satireSlice';
import type { SatireArchetypeId } from '../../utils/satireCatalog';

export type CuratedSpecimenId =
  | 'LEAK_GOV'
  | 'LEAK_PSEUDOSCIENCE'
  | 'FORUM_EPISTEMIC'
  | 'FORUM_CYBER'
  | 'ARTICLE_CHRONOLOGY'
  | 'ARTICLE_ANCIENT'
  | 'BROADCAST_COSMIC'
  | 'BROADCAST_BIO';

export interface CuratedSpecimenMeta {
  readonly id: CuratedSpecimenId;
  readonly format: SatireFormat;
  readonly localeKey: string;
  readonly params: SatireParams;
}

export interface OfflineSpecimen {
  readonly id: CuratedSpecimenId;
  readonly data: SatireResponse;
  readonly format: SatireFormat;
  readonly params: SatireParams;
}

/**
 * Language-neutral parameter metadata for the curated offline fictional specimens (#372).
 * Covers all eight narrative archetypes and all four output formats (two per format).
 * Localized titles and bodies live in `apps/web/locales/{en,de}/satire.json` under `specimens.*`
 * so i18n parity tests cover every specimen and no German copy is embedded in TypeScript.
 */
export const CURATED_SPECIMENS: readonly CuratedSpecimenMeta[] = [
  {
    id: 'LEAK_GOV',
    format: 'LEAK',
    localeKey: 'satire.specimens.LEAK',
    params: { subject: 'ORBITAL_ARCHIVE', archetype: 'GOV', paranoia: 76, format: 'LEAK', origin: 'specimen' },
  },
  {
    id: 'LEAK_PSEUDOSCIENCE',
    format: 'LEAK',
    localeKey: 'satire.specimens.gallery.LEAK_PSEUDOSCIENCE',
    params: { subject: 'PHANTOM_INSTITUTE', archetype: 'PSEUDOSCIENCE', paranoia: 68, format: 'LEAK', origin: 'specimen' },
  },
  {
    id: 'FORUM_EPISTEMIC',
    format: 'FORUM',
    localeKey: 'satire.specimens.FORUM',
    params: { subject: 'SYNTHETIC_INDEX', archetype: 'EPISTEMIC', paranoia: 84, format: 'FORUM', origin: 'specimen' },
  },
  {
    id: 'FORUM_CYBER',
    format: 'FORUM',
    localeKey: 'satire.specimens.gallery.FORUM_CYBER',
    params: { subject: 'ALGO_TAXONOMY', archetype: 'CYBER', paranoia: 82, format: 'FORUM', origin: 'specimen' },
  },
  {
    id: 'ARTICLE_CHRONOLOGY',
    format: 'ARTICLE',
    localeKey: 'satire.specimens.ARTICLE',
    params: { subject: 'CHRONOLOGY_GAP', archetype: 'CHRONOLOGY', paranoia: 64, format: 'ARTICLE', origin: 'specimen' },
  },
  {
    id: 'ARTICLE_ANCIENT',
    format: 'ARTICLE',
    localeKey: 'satire.specimens.gallery.ARTICLE_ANCIENT',
    params: { subject: 'PALIMPSEST', archetype: 'ANCIENT', paranoia: 72, format: 'ARTICLE', origin: 'specimen' },
  },
  {
    id: 'BROADCAST_COSMIC',
    format: 'BROADCAST',
    localeKey: 'satire.specimens.BROADCAST',
    params: { subject: 'OBSERVATORY_LOG', archetype: 'COSMIC', paranoia: 89, format: 'BROADCAST', origin: 'specimen' },
  },
  {
    id: 'BROADCAST_BIO',
    format: 'BROADCAST',
    localeKey: 'satire.specimens.gallery.BROADCAST_BIO',
    params: { subject: 'LAB_NOTEBOOK', archetype: 'BIO', paranoia: 79, format: 'BROADCAST', origin: 'specimen' },
  },
];

function materializeSpecimen(meta: CuratedSpecimenMeta, t: TFunction): OfflineSpecimen {
  return {
    id: meta.id,
    format: meta.format,
    params: meta.params,
    data: {
      title: t(`${meta.localeKey}.title`),
      content: t(`${meta.localeKey}.content`),
    },
  };
}

export function getOfflineSpecimenById(id: CuratedSpecimenId, t: TFunction): OfflineSpecimen {
  const match = CURATED_SPECIMENS.find((item) => item.id === id) ?? CURATED_SPECIMENS[0];
  return materializeSpecimen(match, t);
}

export function getOfflineSpecimen(
  format: SatireFormat,
  t: TFunction,
  preferredArchetype?: SatireArchetypeId,
): OfflineSpecimen {
  const exact = preferredArchetype
    ? CURATED_SPECIMENS.find((item) => item.format === format && item.params.archetype === preferredArchetype)
    : undefined;
  const fallback = CURATED_SPECIMENS.find((item) => item.format === format) ?? CURATED_SPECIMENS[0];
  return materializeSpecimen(exact ?? fallback, t);
}

export interface SafeExportLabels {
  readonly banner: string;
  readonly footer: string;
  readonly formatLabel: string;
}

/**
 * Wraps copied or exported Generator text with an unmistakable fictional-satire watermark
 * so satire artifacts cannot be detached from their media-literacy framing (#372).
 */
export function formatSafeExportText(
  satire: SatireResponse,
  labels: SafeExportLabels,
): string {
  const divider = '='.repeat(60);
  return [
    divider,
    labels.banner,
    `[${labels.formatLabel}]`,
    divider,
    '',
    satire.title,
    '',
    satire.content,
    '',
    divider,
    labels.footer,
    divider,
  ].join('\n');
}
