import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import '@/i18n/init';
import settingsReducer from '@/store/slices/settingsSlice';
import { LinkedAuthors } from '@/components/LinkedAuthors';
import { AUTHORS_FULL } from '@/data/enriched';
import { UNREVIEWED_AUTHORS } from '@/data/authors.unreviewed';

const store = configureStore({ reducer: { settings: settingsReducer } });
const open = (ids: string[] | undefined) => {
  const onOpen = vi.fn();
  const view = render(<Provider store={store}><LinkedAuthors ids={ids} onOpen={onOpen} /></Provider>);
  return { onOpen, ...view };
};
const hidden = UNREVIEWED_AUTHORS[0].id;

afterEach(cleanup);

describe('LinkedAuthors', () => {
  it('lists only people whose profile is shown, by name', () => {
    const { onOpen } = open([hidden, AUTHORS_FULL[0].id]);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map(({ textContent }) => textContent)).toEqual([AUTHORS_FULL[0].name]);
    fireEvent.click(buttons[0]);
    expect(onOpen).toHaveBeenCalledWith(AUTHORS_FULL[0].id);
  });

  it.each([[undefined], [[]], [[hidden]]])('shows nothing for %j', (ids) => {
    expect(open(ids).container.textContent).toBe('');
  });
});
