import { describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@/i18n/init';
import { EffortPicker } from '@/components/settings/EffortPicker';
import { EFFORT_BUDGETS, effortFor } from '@/config/aiModels';

describe('EffortPicker', () => {
  it.each([[0, 0], [1024, 0], [2048, 1], [4096, 1], [8192, 2]])('shows the stored value %s as one of three levels', (budget, index) => {
    cleanup();
    render(<EffortPicker budget={budget} onChange={vi.fn()} />);
    expect(screen.getAllByRole<HTMLInputElement>('radio').map(({ checked }) => checked)).toEqual([0, 1, 2].map((i) => i === index));
  });

  it('stores a number that selects the same level again', () => {
    cleanup();
    const onChange = vi.fn();
    render(<EffortPicker budget={1024} onChange={onChange} />);
    fireEvent.click(screen.getAllByRole('radio')[2]);
    expect(onChange).toHaveBeenCalledWith(EFFORT_BUDGETS.high);
    for (const [level, budget] of Object.entries(EFFORT_BUDGETS)) expect(effortFor(budget)).toBe(level);
  });
});
