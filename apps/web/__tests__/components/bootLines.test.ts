/** The intro console reports checks of the real state, never invented system facts (#302). */
import { describe, expect, it } from 'vitest';
import { type BootEnvironment, bootLines } from '@/components/onboarding/bootLines';
import de from '@/locales/de/onboarding.json';
import en from '@/locales/en/onboarding.json';

const ready: BootEnvironment = { version: '2.1.0', secureContext: true, localVault: true, encryption: true, theories: 76, provider: 'gemini' };

describe('boot lines', () => {
  it('report every check as passed when the browser can do it', () => {
    expect(bootLines(ready).map(({ key, state }) => `${key}:${state}`)).toEqual([
      'kernel:info', 'secure:ok', 'vault:ok', 'crypto:ok', 'archive:ok', 'uplink:info', 'welcome:info',
    ]);
  });

  it('report a missing capability as missing, never as passed', () => {
    const lines = bootLines({ ...ready, secureContext: false, localVault: false, encryption: false });
    expect(lines.filter(({ state }) => state === 'missing').map(({ key }) => key)).toEqual(['insecure', 'noVault', 'noCrypto']);
  });

  it('carry the real version, count and provider', () => {
    const values = Object.fromEntries(bootLines(ready).map(({ key, values: v }) => [key, v]));
    expect(values.kernel).toEqual({ version: '2.1.0' });
    expect(values.archive).toEqual({ count: 76 });
    expect(values.uplink).toEqual({ provider: 'GEMINI' });
  });

  it.each([['de', de], ['en', en]] as const)('have a text for every line in %s, and none invents a fact', (_language, texts) => {
    const keys = ['kernel', 'secure', 'insecure', 'vault', 'noVault', 'crypto', 'noCrypto', 'archive', 'uplink', 'welcome'];
    expect(Object.keys(texts.boot.lines).sort()).toEqual([...keys].sort());
    expect(JSON.stringify(texts.boot)).not.toMatch(/64 ?TB|identit|Gemini 2\.5|kernel v|confirmed|bestätigt/i);
    // Only the presence of the API is checked, so the lines claim availability, not a working vault.
    expect(`${texts.boot.lines.vault} ${texts.boot.lines.crypto}`).not.toMatch(/\bOK\b/);
  });
});
