import { describe, expect, it } from 'vitest';
import i18n from '../../i18n/init';

const PAGES = [
  ['help', 'pageTitle', () => import('../../components/help/useHelpContent')],
  ['whatsNew', 'title', () => import('../../components/ui/WhatsNewModal')],
  ['satire', 'ui.specimenGallery', () => import('../../utils/satireCatalog')],
] as const;

describe('texts of lazily loaded pages', () => {
  it.each(PAGES)('%s: come with the module that uses them, in both languages', async (namespace, key, load) => {
    expect(i18n.exists(`${namespace}.${key}`)).toBe(false);
    await load();
    for (const lng of ['de', 'en']) {
      const text = i18n.t(`${namespace}.${key}`, { lng, fallbackLng: [] });
      expect(text).not.toBe(`${namespace}.${key}`);
      expect(i18n.t(key, { lng, ns: namespace, fallbackLng: [] })).toBe(text);
    }
    // The texts of the start stay.
    expect(i18n.exists('common.loading')).toBe(true);
  });
});
