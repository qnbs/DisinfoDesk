import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { FramedNotice } from '@/components/FramedNotice';
import de from '@/locales/de/common.json';
import en from '@/locales/en/common.json';

afterEach(cleanup);

describe.each([['de', de], ['en', en]] as const)('FramedNotice (%s)', (language, { framed }) => {
  it('explains itself, and offers nothing but a way out of the foreign page', async () => {
    await i18n.changeLanguage(language);
    const { container } = render(<FramedNotice />);
    expect(screen.getByRole('alert')).toHaveTextContent(framed.text);
    const link = screen.getByRole('link', { name: framed.open });
    expect(link).toHaveAttribute('href', window.location.href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(container.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(1);
  });
});
