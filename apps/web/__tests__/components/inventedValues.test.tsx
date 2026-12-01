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
import rootPackage from '../../../../package.json';

const sources = import.meta.glob('../../components/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as
  Record<string, string>;

/**
 * Number of calls per file that are decoration, animation, simulation or identifiers. A new
 * call anywhere fails the test and needs a decision: the value must never be shown as a fact.
 */
const RANDOM_CALLS: Record<string, number> = {
  AuthorLibrary: 4,
  DangerousNarratives: 5,
  Dashboard: 4,
  DatabaseManager: 1,
  DebunkChat: 1,
  SatireGenerator: 3,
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
  ])('contains no %s', (_label, pattern) => {
    const offenders = Object.entries(sources).filter(([, code]) => pattern.test(code)).map(([path]) => path);
    expect(offenders).toEqual([]);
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
