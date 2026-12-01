import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@/i18n/init';
import { FramedNotice } from '@/components/FramedNotice';
import de from '@/locales/de/common.json';
import en from '@/locales/en/common.json';

afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('FramedNotice (%s)', (language, { framed }) => {
  it('explains itself, and offers nothing but a way out of the foreign page', () => {
    const { container } = render(<FramedNotice language={language} />);
    expect(screen.getByRole('alert')).toHaveTextContent(framed.text);
    const link = screen.getByRole('link', { name: framed.open });
    expect(link).toHaveAttribute('href', window.location.href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(container.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(1);
  });

  it('uses the language of the browser', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(language === 'de' ? 'de-AT' : 'fr-FR');
    render(<FramedNotice />);
    expect(screen.getByRole('heading')).toHaveTextContent(framed.title);
  });
});
