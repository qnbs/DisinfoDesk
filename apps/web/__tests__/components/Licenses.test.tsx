import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Licenses } from '@/components/settings/sections/Licenses';
import rust from '../../licenses-desktop/THIRD-PARTY-RUST.txt?raw';
import workbox from '../../public/licenses/workbox-MIT.txt?raw';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Licenses', () => {
  it('shows a license file of the app itself', async () => {
    const fetched = vi.fn().mockResolvedValue({ ok: true, text: async () => 'MIT License text' });
    vi.stubGlobal('fetch', fetched);
    render(<Licenses />);
    fireEvent.click(screen.getByRole('button', { name: 'THIRD-PARTY-JAVASCRIPT.txt' }));
    expect(await screen.findByText('MIT License text')).toBeTruthy();
    expect(fetched.mock.calls[0][0]).toMatch(/^\/.*licenses\/THIRD-PARTY-JAVASCRIPT\.txt$/);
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
