import { describe, expect, it } from 'vitest';
import { APP_BUILD_DATE, APP_BUILD_SHA, APP_BUILD_STAMP, APP_VERSION, formatBuildIdentity } from '@/config/appInfo';

describe('appInfo build identity (A-08)', () => {
  it('exposes non-empty version, build SHA, build date, and combined stamp', () => {
    expect(APP_VERSION.length).toBeGreaterThan(0);
    expect(APP_BUILD_SHA.length).toBeGreaterThan(0);
    expect(APP_BUILD_DATE.length).toBeGreaterThan(0);
    expect(APP_BUILD_STAMP).toBe(formatBuildIdentity(APP_VERSION, APP_BUILD_SHA, APP_BUILD_DATE));
  });

  it('formats explicit build identity deterministically', () => {
    expect(formatBuildIdentity('2.1.0-rc.2', '86fc349', '2026-12-03')).toBe('2.1.0-rc.2+86fc349 (2026-12-03)');
  });
});
