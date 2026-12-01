import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import settingsReducer from '@/store/slices/settingsSlice';
import { SharedView } from '@/components/SharedView';
import { generateShareLink } from '@/services/shareService';
import de from '@/locales/de/detail.json';
import en from '@/locales/en/detail.json';

const store = configureStore({ reducer: { settings: settingsReducer } });

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('SharedView references', () => {
  it.each([['en', en] as const, ['de', de] as const])(
    'shows payload references as unverified, unlinked text (%s)',
    (lang, strings) => {
      const url = 'https://example.org/invented';
      const link = generateShareLink({
        type: 'report', id: 'x', title: 'T', lang, references: [{ title: 'Invented study', url }],
      });
      window.location.hash = link.slice(link.indexOf('#'));
      render(<Provider store={store}><SharedView /></Provider>);

      expect(screen.getByText(strings.provenance.suggestedHeading)).toBeTruthy();
      expect(screen.getByText('Invented study')).toBeTruthy();
      expect(document.querySelector(`a[href^="${url}"]`)).toBeNull();
    },
  );
});
