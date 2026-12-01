import { translate } from '../i18n/translate';
import type { Language } from '../types';

const NAMED_ERRORS: Record<string, string> = {
  PROVIDER_MODEL_NOT_FOUND: 'services.routing.modelNotFound',
  PROVIDER_REFUSED: 'services.routing.refused',
  PROVIDER_TRUNCATED: 'services.routing.truncated',
};

/** The text for a cause that the user can act on, or null. */
export function namedProviderError(message: string | undefined, language: Language): string | null {
  const named = Object.entries(NAMED_ERRORS).find(([code]) => message?.includes(code));
  return named ? translate(named[1], {}, language) : null;
}
