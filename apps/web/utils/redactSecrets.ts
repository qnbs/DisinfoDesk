/** No provider key contains such a character. The format check rejects it, so no part of a key survives redaction. */
export const NOT_IN_KEYS = /[^A-Za-z0-9._-]/;

/** Provider keys by prefix. Google auth keys (`AQ.`) contain dots. The lookbehind keeps base64 data intact, but a key
 * may follow an escaped line break: stored state is JSON inside a string. */
const PROVIDER_KEYS = /(?:(?<![A-Za-z0-9+/])|(?<=\\[nrt]))(?:AIza|AQ\.|xai-|sk-)[A-Za-z0-9._-]{16,}/g;
/** Anything else as long as the shortest accepted key. With dots only if there is a digit: host names stay readable. */
const LONG_TOKENS = /(?=[A-Za-z._-]{0,200}\d)[A-Za-z0-9._-]{30,}|[A-Za-z0-9_-]{30,}/g;

/** Removes provider keys and leaves all other content alone, for data the user keeps. */
export const redactProviderKeys = (text: string): string => text.replace(PROVIDER_KEYS, '[REDACTED]');

/** Removes provider keys and long tokens, for logs. */
export const redactSecrets = (text: string): string => redactProviderKeys(text).replace(LONG_TOKENS, '[REDACTED]');
