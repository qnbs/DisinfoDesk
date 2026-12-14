
import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { Language } from '../types';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { setLanguage as setReduxLanguage } from '../store/slices/settingsSlice';
import { LANGUAGE_PREFERENCE_KEY } from '../config/storageNames';
import { getDocumentTitle, resolveInitialLanguage } from '../utils/languageResolution';
import { writeItem } from '../utils/safeStorage';
import i18n from '../i18n/init';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const language = useAppSelector(state => state.settings.language);
  const dispatch = useAppDispatch();

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = getDocumentTitle(language);
    if (language !== resolveInitialLanguage()) {
      writeItem(LANGUAGE_PREFERENCE_KEY, language);
    }
    void i18n.changeLanguage(language);
  }, [language]);

  const setLanguage = (lang: Language) => {
    writeItem(LANGUAGE_PREFERENCE_KEY, lang);
    dispatch(setReduxLanguage(lang));
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
