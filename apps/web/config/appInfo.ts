import { version } from '../../../package.json';

declare const __APP_BUILD_SHA__: string | undefined;
declare const __APP_BUILD_DATE__: string | undefined;

/** The only version shown in the app. package.json, Cargo.toml and tauri.conf.json are kept equal by a test. */
export const APP_VERSION: string = version;

/** Short git commit SHA injected at build time (no PII, no runtime network call). */
export const APP_BUILD_SHA: string =
  typeof __APP_BUILD_SHA__ === 'string' && __APP_BUILD_SHA__.trim() ? __APP_BUILD_SHA__.trim() : 'dev';

/** Commit date (YYYY-MM-DD) injected at build time for deterministic builds. */
export const APP_BUILD_DATE: string =
  typeof __APP_BUILD_DATE__ === 'string' && __APP_BUILD_DATE__.trim() ? __APP_BUILD_DATE__.trim() : 'unknown';

export function formatBuildIdentity(
  ver: string = APP_VERSION,
  sha: string = APP_BUILD_SHA,
  date: string = APP_BUILD_DATE,
): string {
  return `${ver}+${sha} (${date})`;
}

/** Combined version + short SHA + commit date stamp for diagnostics and exported reports. */
export const APP_BUILD_STAMP: string = formatBuildIdentity(APP_VERSION, APP_BUILD_SHA, APP_BUILD_DATE);
