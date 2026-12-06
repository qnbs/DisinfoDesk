import type { TFunction } from 'i18next';
import type { SatireParams, SatireResponse } from '../../types';
import type { SatireFormat } from '../../store/slices/satireSlice';

export interface OfflineSpecimen {
  readonly data: SatireResponse;
  readonly format: SatireFormat;
  readonly params: SatireParams;
}

/**
 * Language-neutral parameter metadata for the curated offline fictional specimens (#372).
 * Localized titles and bodies live in `apps/web/locales/{en,de}/satire.json` under `specimens.*`
 * so i18n parity tests cover every specimen and no German copy is embedded in TypeScript.
 */
const SPECIMEN_PARAMS: Record<SatireFormat, SatireParams> = {
  LEAK: { subject: 'ORBITAL_ARCHIVE', archetype: 'GOV', paranoia: 76, format: 'LEAK', origin: 'specimen' },
  FORUM: { subject: 'SYNTHETIC_INDEX', archetype: 'EPISTEMIC', paranoia: 84, format: 'FORUM', origin: 'specimen' },
  ARTICLE: { subject: 'CHRONOLOGY_GAP', archetype: 'CHRONOLOGY', paranoia: 64, format: 'ARTICLE', origin: 'specimen' },
  BROADCAST: { subject: 'OBSERVATORY_LOG', archetype: 'COSMIC', paranoia: 89, format: 'BROADCAST', origin: 'specimen' },
};

export function getOfflineSpecimen(format: SatireFormat, t: TFunction): OfflineSpecimen {
  return {
    format,
    params: SPECIMEN_PARAMS[format],
    data: {
      title: t(`satire.specimens.${format}.title`),
      content: t(`satire.specimens.${format}.content`),
    },
  };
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
