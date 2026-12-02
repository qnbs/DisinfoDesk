import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { RouteError } from '@/components/RouteError';
import de from '@/locales/de/common.json';
import en from '@/locales/en/common.json';

const Broken = () => {
  throw new TypeError('x is not a function');
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each([['de', de], ['en', en]] as const)('RouteError (%s)', (language, texts) => {
  it('says what failed, in the language of the app', async () => {
    await i18n.changeLanguage(language);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <Broken />, errorElement: <RouteError /> }])} />);
    expect(screen.getByRole('heading', { name: texts.routeError.title })).toHaveFocus();
    expect(screen.getByText('TypeError: x is not a function')).toBeInTheDocument();
    expect(screen.getByText(texts.routeError.details)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: texts.routeError.reload })).toBeInTheDocument();
  });
});
