import type { AIProvider } from '../../types';
import { isSecureContext } from '../../utils/security';

/** `ok` and `missing` report a check of the real state; `info` reports a fact or a greeting. */
export type BootState = 'ok' | 'missing' | 'info';

export interface BootLine {
  /** Key below `onboarding.boot.lines`. */
  key: string;
  state: BootState;
  values?: Record<string, string | number>;
}

/**
 * What the boot console looks at. Everything comes from the browser or the app, nothing is assumed. The vault and the
 * encryption are reported as available when the browser offers their API; the lines say so and claim no more.
 */
export interface BootEnvironment {
  version: string;
  secureContext: boolean;
  localVault: boolean;
  encryption: boolean;
  theories: number;
  provider: AIProvider;
}

export function readEnvironment(version: string, theories: number, provider: AIProvider): BootEnvironment {
  return {
    version,
    // The helper of the app accepts HTTPS where a WebView lacks the flag.
    secureContext: isSecureContext(),
    localVault: typeof indexedDB !== 'undefined',
    encryption: typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined',
    theories,
    provider,
  };
}

const check = (passed: boolean, ok: string, missing: string): BootLine =>
  passed ? { key: ok, state: 'ok' } : { key: missing, state: 'missing' };

/**
 * The lines of the boot console (#302). Earlier versions printed invented system facts ("Mem: 64TB OK",
 * "Identity confirmed"); these report what the app can actually do in this browser, and a failed check as such.
 */
export function bootLines(environment: BootEnvironment): BootLine[] {
  return [
    { key: 'kernel', state: 'info', values: { version: environment.version } },
    check(environment.secureContext, 'secure', 'insecure'),
    check(environment.localVault, 'vault', 'noVault'),
    check(environment.encryption, 'crypto', 'noCrypto'),
    { key: 'archive', state: 'ok', values: { count: environment.theories } },
    { key: 'uplink', state: 'info', values: { provider: environment.provider.toUpperCase() } },
    { key: 'welcome', state: 'info' },
  ];
}
