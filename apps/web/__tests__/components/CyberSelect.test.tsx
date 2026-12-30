import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CyberSelect } from '@/components/ui/Common';

const componentSources = import.meta.glob('../../components/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('CyberSelect modern dropdown system', () => {
  it('renders an accessible native combobox with active highlight and change handling', () => {
    const onChange = vi.fn();
    render(
      <CyberSelect aria-label="Verdict filter" value="MISLEADING" active onChange={onChange}>
        <option value="ALL">All Verdicts</option>
        <option value="MISLEADING">Misleading</option>
      </CyberSelect>,
    );

    const select = screen.getByRole('combobox', { name: 'Verdict filter' });
    expect(select.parentElement?.tagName).toBe('SPAN');
    expect(select).toHaveClass('cyber-select');
    expect(select).toHaveAttribute('data-active', 'true');
    fireEvent.change(select, { target: { value: 'ALL' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('replaces every raw <select> element across components with CyberSelect', () => {
    const offenders = Object.entries(componentSources)
      .filter(([path, code]) => !path.endsWith('/CyberSelect.tsx') && /<select\b/.test(code))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });

  it('provides progressive base-select picker styling with reduced-motion and high-contrast focus fallbacks in styles.css', () => {
    const css = readFileSync(resolve(__dirname, '../../styles.css'), 'utf8');
    expect(css).toContain('@supports (appearance: base-select)');
    expect(css).toContain('::picker(select)');
    expect(css).toContain('@starting-style');
    expect(css).toContain('transition-behavior: allow-discrete');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.motion-reduce .cyber-select:open::picker-icon');
    expect(css).toContain('@layer components {\n  .cyber-select-wrap {');
    expect(css).toContain('.cyber-select:focus-visible {\n  outline: 2px solid var(--dd-color-focus);');
  });

  it('uses mobile-safe 16px base font size on standard form selects and associates cleanly with wrapping labels', () => {
    render(
      <label>
        Price limit
        <CyberSelect defaultValue="">
          <option value="">Any</option>
          <option value="0">Free only</option>
        </CyberSelect>
      </label>,
    );

    const select = screen.getByRole('combobox', { name: 'Price limit' });
    expect(select).toHaveClass('text-base', 'md:text-sm');
  });
});
