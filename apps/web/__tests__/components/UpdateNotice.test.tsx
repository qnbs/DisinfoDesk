import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { UpdateNotice } from '@/components/UpdateNotice';
import de from '@/locales/de/common.json';
import en from '@/locales/en/common.json';

const update = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    state: 'none',
    apply: vi.fn(),
    getState: () => update.state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); },
    become(state: string) { update.state = state; for (const listener of listeners) listener(); },
  };
});
vi.mock('@/services/appUpdate', () => ({ appUpdate: update }));

beforeEach(() => {
  vi.clearAllMocks();
  update.state = 'none';
});
afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('UpdateNotice (%s)', (language, { update: texts }) => {
  beforeEach(async () => {
    await i18n.changeLanguage(language);
    render(<UpdateNotice />);
  });

  it('is empty, but present for screen readers, while there is nothing to say', () => {
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it.each(['available', 'active'] as const)('says that a version is %s and what reloading costs', (state) => {
    act(() => update.become(state));
    expect(screen.getByRole('status')).toHaveTextContent(texts[state]);
    expect(texts[state]).toMatch(/ungespeichert|unsaved/i);
    fireEvent.click(screen.getByRole('button', { name: texts.apply }));
    expect(update.apply).toHaveBeenCalledOnce();
  });

  it('can be postponed, and returns when another tab has updated the app', () => {
    act(() => update.become('available'));
    fireEvent.click(screen.getByRole('button', { name: texts.later }));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(update.apply).not.toHaveBeenCalled();
    act(() => update.become('active'));
    expect(screen.getByRole('status')).toHaveTextContent(texts.active);
  });
});
