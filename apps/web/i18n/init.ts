import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Language } from '../types';
import { buildI18nResources, i18nNamespaces } from './buildResources';

void i18n.use(initReactI18next).init({
  resources: buildI18nResources(),
  lng: 'de' satisfies Language,
  fallbackLng: 'de',
  defaultNS: 'translation',
  ns: [...i18nNamespaces],
  fallbackNS: 'translation',
  keySeparator: '.',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export default i18n;
