/**
 * Guards #162 and #174: the app must not present random or constant values as measurements,
 * and must not attach scores, traits or verdicts to real people.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { GenerationHUD } from '@/components/ui/GenerationHUD';
import { APP_VERSION } from '@/config/appInfo';
import deAuthors from '@/locales/de/authors.json';
import enAuthors from '@/locales/en/authors.json';
import deChat from '@/locales/de/chat.json';
import enChat from '@/locales/en/chat.json';
import dePrivacy from '@/locales/de/privacy.json';
import enPrivacy from '@/locales/en/privacy.json';
import rootPackage from '../../../../package.json';

const sources = import.meta.glob('../../components/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as
  Record<string, string>;

/**
 * Number of calls per file that are decoration, animation, simulation or identifiers. A new
 * call anywhere fails the test and needs a decision: the value must never be shown as a fact.
 */
const RANDOM_CALLS: Record<string, number> = {
  AuthorLibrary: 4,
  DebunkChat: 1,
  // The sparks of the Generator's reactor: play that changes nothing in the result (#371).
  NoiseField: 5,
  // The scrambling characters of the Generator and the vault: decoration, shared by both (#349).
  ScrambleText: 1,
  TheoryEditor: 1,
  ViralAnalysis: 9,
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('invented values', () => {
  it('uses randomness only where it is decoration, simulation or an identifier', () => {
    const calls = Object.entries(sources)
      .map(([path, code]) => [path.replace(/^.*\/|\.tsx$/g, ''), code.split('Math.random').length - 1] as const)
      .filter(([, count]) => count > 0);
    expect(Object.fromEntries(calls)).toEqual(RANDOM_CALLS);
  });

  it.each([
    ['a hard-coded latency', /atency[^\n]{0,40}\d+\s?ms/],
    ['an uptime', /99\.9%/],
    ['a transport claim', /TLS 1\.3/],
    ['a version literal', />\s*v\d+\.\d+\.\d+/],
    ['a signal strength', /\bdBm\b/],
    ['an uptime without a measurement', /UPTIME/],
    ['a curve drawn from a formula as if it were data', /val: [^\n]*Math\.(sin|cos)/],
    ['a confidence that no model has stated', /CONFIDENCE|[Cc]onfidence\s*[:=]/],
    ['a value computed from the length of something', /\.length\s*(\*\s*\d+\s*\+[^\n]*)?%/],
    ['a prediction or index from keywords', /Virality Prediction|Threat Index|keywordMatches/],
    ['a process id', /\bPID\b/],
    ['a year that is computed from another one', /[yY]ear[^\n]{0,60}\)\s*\+\s*\d/],
    ['an assumed storage quota', /\/ 50 MB|50MB quota/],
    ['a claim of complete security', /100\s?% ?SECURE|SECURE (VAULT|ENVIRONMENT|LINE)/i],
  ])('contains no %s', (_label, pattern) => {
    const offenders = Object.entries(sources).filter(([, code]) => pattern.test(code)).map(([path]) => path);
    expect(offenders).toEqual([]);
  });

  it('does not call a chat with a provider encrypted or secure', () => {
    const text = JSON.stringify([deChat, enChat]);
    expect(text).not.toMatch(/AES|secure line|sichere leitung|"(ENCRYPTED|VERSCHLÜSSELT)"/i);
  });

  it('promises nothing in the privacy notice that the app does not do', () => {
    const text = JSON.stringify([dePrivacy, enPrivacy]);
    expect(text).not.toMatch(/SHA-?256|import-funktion|export\/import|keine DSGVO|no GDPR|ausschließlich lokal im Browser|exclusively locally|Cross-Domain-Polic/i);
  });

  it('has no psychological labels for authors', () => {
    const text = JSON.stringify([deAuthors, enAuthors]);
    expect(text).not.toMatch(/paranoi|cognitive hazard|kognitive gefahr|manipulation|psychogramm|neural profil/i);
  });

  it('shows the package version', () => {
    expect(APP_VERSION).toBe(rootPackage.version);
  });

  it('shows elapsed time while waiting, but no progress, speed or confidence', () => {
    vi.useFakeTimers();
    render(<GenerationHUD mode="ANALYSIS" isVisible />);
    act(() => { vi.advanceTimersByTime(3000); });
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('3 s');
    expect(status.textContent).not.toMatch(/%|token|latency|confiden|konfiden|gemini/i);
  });

  it('renders nothing when hidden', () => {
    render(<GenerationHUD mode="IMAGE" isVisible={false} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
