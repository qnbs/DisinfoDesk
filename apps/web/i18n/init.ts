import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { translations } from '../locales/resources';
import type { Language } from '../types';

void i18n.use(initReactI18next).init({
  resources: {
    de: { translation: translations.de },
    en: { translation: translations.en },
  },
  lng: 'de' satisfies Language,
  fallbackLng: 'de',
  keySeparator: '.',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export default i18n;
