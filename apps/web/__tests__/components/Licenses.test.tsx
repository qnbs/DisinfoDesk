import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Licenses } from '@/components/settings/sections/Licenses';
import rootLicense from '../../../../LICENSE?raw';
import rootNotice from '../../../../NOTICE?raw';
import publicLicense from '../../public/licenses/LICENSE-APACHE-2.0.txt?raw';
import publicNotice from '../../public/licenses/NOTICE.txt?raw';
import rust from '../../licenses-desktop/THIRD-PARTY-RUST.txt?raw';
import workbox from '../../public/licenses/workbox-MIT.txt?raw';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Licenses', () => {
  it('shows the project Apache-2.0 license and NOTICE alongside third-party notices', async () => {
    const fetched = vi.fn().mockResolvedValue({ ok: true, text: async () => 'Apache License Version 2.0' });
    vi.stubGlobal('fetch', fetched);
    render(<Licenses />);
    fireEvent.click(screen.getByRole('button', { name: 'LICENSE-APACHE-2.0.txt' }));
    expect(await screen.findByText('Apache License Version 2.0')).toBeTruthy();
    expect(fetched.mock.calls[0][0]).toMatch(/^\/.*licenses\/LICENSE-APACHE-2\.0\.txt$/);
    expect(screen.getByRole('button', { name: 'NOTICE.txt' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'THIRD-PARTY-JAVASCRIPT.txt' })).toBeTruthy();
  });

  it('announces loading and ignores an answer that arrives too late', async () => {
    const answers = new Map<string, (value: unknown) => void>();
    vi.stubGlobal('fetch', vi.fn((url: string) => new Promise((resolve) => {
      answers.set(url.replace(/^.*\//, ''), (text) => resolve({ ok: true, text: async () => text }));
    })));
    render(<Licenses />);
    fireEvent.click(screen.getByRole('button', { name: 'inter-OFL.txt' }));
    expect(screen.getByRole('status').textContent).not.toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'workbox-MIT.txt' }));
    answers.get('workbox-MIT.txt')!('second');
    expect(await screen.findByText('second')).toBeTruthy();
    answers.get('inter-OFL.txt')!('first, too late');
    await new Promise((resolve) => setTimeout(resolve));
    expect(screen.queryByText('first, too late')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('says so when a file is missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    render(<Licenses />);
    fireEvent.click(screen.getByRole('button', { name: 'workbox-MIT.txt' }));
    expect(await screen.findByText(/geladen werden|could not be loaded/)).toBeTruthy();
  });

  it('keeps the bundled Apache-2.0 LICENSE and NOTICE identical to the repository root', () => {
    expect(publicLicense).toBe(rootLicense);
    expect(rootLicense).toContain('Apache License');
    expect(rootLicense).toContain('Version 2.0, January 2004');
    expect(publicNotice).toBe(rootNotice);
    expect(rootNotice).toContain('Copyright 2025-2026 qnbs');
    expect(rootNotice).toContain('Natural Earth');
  });

  it('ships notices without strong copyleft licenses', () => {
    expect(workbox).toContain('Permission is hereby granted, free of charge');
    const entries = rust.split('\n').filter((line) => / \| .+ \| https?:/.test(line));
    expect(entries.length).toBeGreaterThan(300);
    // Every crate has a text, not only a line in the list.
    const texts = rust.slice(rust.indexOf('='.repeat(80)));
    const named = entries.map((line) => line.split(' | ')[0]);
    expect(named.filter((crate) => !texts.includes(crate))).toEqual([]);
    const licenses = entries.map((line) => line.split(' | ')[1]);
    // A copyleft license is acceptable only as one alternative among permissive ones.
    expect(licenses.filter((license) => /GPL/.test(license) && !/ OR /.test(license))).toEqual([]);
  });
});
