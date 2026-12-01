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

/** Decoration, animation, simulation or identifiers: the value is never shown as a fact. */
const RANDOM_ALLOWED = [
  'AuthorLibrary', 'Dashboard', 'DangerousNarratives', 'DatabaseManager', 'DebunkChat',
  'SatireGenerator', 'TheoryEditor', 'ViralAnalysis',
];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('invented values', () => {
  it('uses randomness only where it is decoration, simulation or an identifier', () => {
    const offenders = Object.entries(sources)
      .filter(([, code]) => code.includes('Math.random'))
      .map(([path]) => path.replace(/^.*\/|\.tsx$/g, ''))
      .filter((name) => !RANDOM_ALLOWED.includes(name));
    expect(offenders).toEqual([]);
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
