import { translate } from '../i18n/translate';
import type { Language } from '../types';

const NAMED_ERRORS: Record<string, string> = {
  AI_POLICY_UNAVAILABLE: 'services.routing.policyUnavailable',
  ANALYSIS_SAVE_FAILED: 'services.routing.analysisSaveFailed',
  CHROME_AI_UNSUPPORTED: 'services.routing.chromeUnavailable',
  MISSING_ANTHROPIC_API_KEY: 'services.routing.missingProviderKey',
  MISSING_GEMINI_API_KEY: 'services.routing.missingGeminiKey',
  MISSING_OPENROUTER_API_KEY: 'services.routing.missingProviderKey',
  MISSING_XAI_API_KEY: 'services.routing.missingProviderKey',
  MODEL_UNAVAILABLE: 'services.routing.chromeUnavailable',
  OLLAMA_ENDPOINT_INVALID: 'settings.ollamaLocality.invalid',
  PROVIDER_BUDGET: 'services.routing.budget',
  PROVIDER_BUSY: 'services.routing.busy',
  PROVIDER_DAILY_LIMIT: 'services.routing.dailyLimit',
  PROVIDER_KEY_REJECTED: 'services.routing.keyRejected',
  PROVIDER_MINUTE_LIMIT: 'services.routing.minuteLimit',
  PROVIDER_MODEL_NOT_FOUND: 'services.routing.modelNotFound',
  PROVIDER_NO_HOST: 'services.routing.noHost',
  PROVIDER_PAUSED: 'services.routing.paused',
  PROVIDER_QUOTA: 'services.routing.quota',
  PROVIDER_REFUSED: 'services.routing.refused',
  PROVIDER_TRUNCATED: 'services.routing.truncated',
  PROVIDER_UNAVAILABLE: 'services.routing.providerUnavailable',
  RATE_LIMIT_EXCEEDED: 'services.routing.ownLimit',
  RULES_INSUFFICIENT: 'services.noKey.insufficient',
};

/** Causes that must be reported: a substitute result would hide what the user has to change. */
export function mustBeReported(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return /AI_POLICY_UNAVAILABLE|MISSING_|RATE_LIMIT|CHROME_AI|PROVIDER_(BUDGET|BUSY|DAILY_LIMIT|KEY_REJECTED|MINUTE_LIMIT|MODEL_NOT_FOUND|NO_HOST|PAUSED|QUOTA|REFUSED|TRUNCATED|UNAVAILABLE)/.test(message);
}

/** The text for a cause that the user can act on, or null. */
export function namedProviderError(message: string | undefined, language: Language): string | null {
  const named = Object.entries(NAMED_ERRORS).find(([code]) => message?.includes(code));
  return named ? translate(named[1], {}, language) : null;
}

/** Codes of the app without a text of their own. A provider may use codes too, such as PERMISSION_DENIED. */
const OWN_CODE = /^(PROVIDER_[A-Z_]+|KEY_VAULT_UNAVAILABLE)$/;

/** Like `namedProviderError`, or a code of the app as it is. Text that a provider wrote gives null. */
export function safeErrorText(message: string, language: Language): string | null {
  return namedProviderError(message, language) ?? (OWN_CODE.test(message) ? message : null);
}
