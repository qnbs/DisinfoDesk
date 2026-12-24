import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { OpenRouterPrivacy } from '@/components/settings/OpenRouterPrivacy';
import en from '@/locales/en/settings.json';
import { privacyLevel } from '@/services/openRouter/privacy';

const texts = en.openRouter.privacy;

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage('en');
});

it('starts without hosts that collect inputs, and warns only when all are allowed', () => {
  const { unmount } = render(<OpenRouterPrivacy />);
  expect(screen.getByRole('group', { name: texts.title })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: new RegExp(texts.noCollection.label) })).toBeChecked();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(texts.any.label) }));
  expect(screen.getByRole('status')).toHaveTextContent(texts.warning);
  expect(privacyLevel()).toBe('any');
  unmount();
  render(<OpenRouterPrivacy />);
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(texts.nothingStored.label) }));
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  expect(privacyLevel()).toBe('nothingStored');
});
