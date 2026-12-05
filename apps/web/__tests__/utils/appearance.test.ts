import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyAppearance, resolveAppearance } from '@/utils/appearance';

const bootstrap = readFileSync(resolve(__dirname, '../../public/assets/theme-bootstrap.js'), 'utf8');

describe('appearance preference', () => {
  beforeEach(() => {
    document.documentElement.dataset.appearance = 'dark';
    document.head.innerHTML = '<meta name="theme-color" content="#020617">';
  });

  it('resolves fixed choices and follows the operating-system preference only for System', () => {
    expect(resolveAppearance('dark', false)).toBe('dark');
    expect(resolveAppearance('light', true)).toBe('light');
    expect(resolveAppearance('system', true)).toBe('dark');
    expect(resolveAppearance('system', false)).toBe('light');
  });

  it('applies document appearance and browser chrome color together', () => {
    expect(applyAppearance('light', true)).toBe('light');
    expect(document.documentElement.dataset.appearance).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#f5f7fb');
  });

  it('sets the cached choice before the app starts and defaults safely when storage is unavailable', () => {
    const runBootstrap = (preference: string | null, systemPrefersDark: boolean) => {
      const meta = { content: '#020617' };
      const documentRoot = { dataset: {} as Record<string, string> };
      runInNewContext(bootstrap, {
        document: { documentElement: documentRoot, querySelector: () => meta },
        window: {
          localStorage: { getItem: vi.fn(() => preference) },
          matchMedia: vi.fn(() => ({ matches: systemPrefersDark })),
        },
      });
      return { appearance: documentRoot.dataset.appearance, themeColor: meta.content };
    };

    expect(runBootstrap('light', true)).toEqual({ appearance: 'light', themeColor: '#f5f7fb' });
    expect(runBootstrap('system', false)).toEqual({ appearance: 'light', themeColor: '#f5f7fb' });
    expect(runBootstrap(null, true)).toEqual({ appearance: 'dark', themeColor: '#020617' });
  });

  it('keeps startup safe if local storage is blocked', () => {
    const meta = { content: '#020617' };
    const documentRoot = { dataset: {} as Record<string, string> };
    runInNewContext(bootstrap, {
      document: { documentElement: documentRoot, querySelector: () => meta },
      window: {
        get localStorage() { throw new Error('storage blocked'); },
        matchMedia: () => ({ matches: false }),
      },
    });
    expect(documentRoot.dataset.appearance).toBe('dark');
  });
});
