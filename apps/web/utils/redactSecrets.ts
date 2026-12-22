/** Provider keys by prefix. Google auth keys (`AQ.`) contain dots. The lookbehind keeps base64 data intact. */
const PROVIDER_KEYS = /(?<![A-Za-z0-9+/])(?:AIza|AQ\.|xai-|sk-)[A-Za-z0-9._~-]{16,}/g;
/** Anything else that is long enough to be a token. */
const LONG_TOKENS = /[A-Za-z0-9_-]{39,}/g;

/** Removes provider keys and leaves all other content alone, for data the user keeps. */
export const redactProviderKeys = (text: string): string => text.replace(PROVIDER_KEYS, '[REDACTED]');

/** Removes provider keys and long tokens, for logs. */
export const redactSecrets = (text: string): string => redactProviderKeys(text).replace(LONG_TOKENS, '[REDACTED]');
