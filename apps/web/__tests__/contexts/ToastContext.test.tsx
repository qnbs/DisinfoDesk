import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from '@/contexts/ToastContext';

const LONG = 'The quota of your API key is used up, or it does not include this function. Check your plan, or try again later.';

function Trigger({ message }: { message: string }) {
  const { showToast } = useToast();
  return <button type="button" onClick={() => showToast(message, 'error')}>show</button>;
}

describe('how long a message stays', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it.each([['Saved', false], [LONG, true]])('gives time to read "%s"', (message, stays) => {
    render(<ToastProvider><Trigger message={message} /></ToastProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'show' }));
    act(() => { vi.advanceTimersByTime(3000); });
    act(() => { vi.advanceTimersByTime(400); });
    expect(Boolean(screen.queryByText(message))).toBe(stays);
    act(() => { vi.advanceTimersByTime(12_000); });
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.queryByText(message)).toBeNull();
  });
});
