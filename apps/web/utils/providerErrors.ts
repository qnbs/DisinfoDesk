import { translate } from '../i18n/translate';
import type { Language } from '../types';

const NAMED_ERRORS: Record<string, string> = {
  AI_POLICY_UNAVAILABLE: 'services.routing.policyUnavailable',
  ANALYSIS_SAVE_FAILED: 'services.routing.analysisSaveFailed',
  OLLAMA_ENDPOINT_INVALID: 'settings.ollamaLocality.invalid',
  PROVIDER_KEY_REJECTED: 'services.routing.keyRejected',
  PROVIDER_MODEL_NOT_FOUND: 'services.routing.modelNotFound',
  PROVIDER_QUOTA: 'services.routing.quota',
  PROVIDER_REFUSED: 'services.routing.refused',
  PROVIDER_TRUNCATED: 'services.routing.truncated',
  RATE_LIMIT_EXCEEDED: 'services.routing.ownLimit',
  RULES_INSUFFICIENT: 'services.noKey.insufficient',
};

/** Causes that must be reported: a substitute result would hide what the user has to change. */
export function mustBeReported(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return /AI_POLICY_UNAVAILABLE|MISSING_|RATE_LIMIT|CHROME_AI|PROVIDER_(KEY_REJECTED|MODEL_NOT_FOUND|QUOTA|REFUSED|TRUNCATED)/.test(message);
}

/** The text for a cause that the user can act on, or null. */
export function namedProviderError(message: string | undefined, language: Language): string | null {
  const named = Object.entries(NAMED_ERRORS).find(([code]) => message?.includes(code));
  return named ? translate(named[1], {}, language) : null;
}

/** Messages that the app writes itself. A provider may use codes too, such as PERMISSION_DENIED, so the form says nothing. */
const OWN_MESSAGE = /^(PROVIDER_[A-Z_]+$|(MISSING_(GEMINI|XAI|ANTHROPIC)_API_KEY|CHROME_AI_UNSUPPORTED|MODEL_UNAVAILABLE|KEY_VAULT_UNAVAILABLE)\b)/;

/** Like `namedProviderError`, or a message of the app as it is. Text that a provider wrote gives null. */
export function safeErrorText(message: string, language: Language): string | null {
  return namedProviderError(message, language) ?? (OWN_MESSAGE.test(message) ? message : null);
}

/** Reports a cause that the user can act on, and nothing otherwise. */
export function reportCause(message: string | undefined, language: Language, report: (text: string) => void): void {
  const text = namedProviderError(message, language);
  if (text) report(text);
}
