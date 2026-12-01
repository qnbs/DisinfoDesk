import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Licenses } from '@/components/settings/sections/Licenses';
import rust from '../../public/licenses/THIRD-PARTY-RUST.txt?raw';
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

  it('says so when a file is missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    render(<Licenses />);
    fireEvent.click(screen.getByRole('button', { name: 'THIRD-PARTY-RUST.txt' }));
    expect(await screen.findByText(/geladen werden|could not be loaded/)).toBeTruthy();
  });

  it('ships notices without strong copyleft licenses', () => {
    expect(workbox).toContain('Permission is hereby granted, free of charge');
    const entries = rust.split('\n').filter((line) => / \| .+ \| https?:/.test(line));
    expect(entries.length).toBeGreaterThan(300);
    const licenses = entries.map((line) => line.split(' | ')[1]);
    // A copyleft license is acceptable only as one alternative among permissive ones.
    expect(licenses.filter((license) => /GPL/.test(license) && !/ OR /.test(license))).toEqual([]);
  });
});
