import { PROVIDER_NAMES } from '../config/providerNames';
import { translate } from '../i18n/translate';
import type { Language, MadeBy } from '../types';

/** Only what was reported; nothing is filled in. */
export const madeByOf = ({ provider, model, host, costUsd }: MadeBy): MadeBy =>
  ({ provider, model, ...(host && { host }), ...(costUsd !== undefined && { costUsd }) });

/** Model, host and reported cost as short texts. What the provider did not say is missing. */
export function madeByParts(madeBy: MadeBy | undefined, language: Language): string[] {
  if (!madeBy) return [];
  const { provider, model, host, costUsd } = madeBy;
  const dollars = new Intl.NumberFormat(language, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 });
  const say = (key: string, values: Record<string, string>) => translate(`evidence.madeBy.${key}`, values, language);
  return [
    say('model', { model, provider: PROVIDER_NAMES[provider] ?? provider }),
    ...(host ? [say('host', { host })] : []),
    ...(costUsd !== undefined ? [say('cost', { cost: dollars.format(costUsd) })] : []),
  ];
}
