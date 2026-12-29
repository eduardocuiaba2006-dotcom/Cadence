import React, { createContext, useContext, useEffect, useMemo } from 'react';
import type { AppLanguage } from '../types';
import { getLocaleTag, TRANSLATIONS, type Translations } from './translations';

interface LanguageContextValue {
  language: AppLanguage;
  locale: string;
  t: Translations;
  setLanguage: (lang: AppLanguage) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'pt-BR',
  locale: 'pt-BR',
  t: TRANSLATIONS['pt-BR'],
  setLanguage: () => {},
});

export const LanguageProvider: React.FC<{
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  children: React.ReactNode;
}> = ({ language, onChangeLanguage, children }) => {
  useEffect(() => {
    document.documentElement.lang = language;
    document.title =
      language === 'pt-BR'
        ? 'Cadence — Planejador Pessoal Completo'
        : 'Cadence — All-in-One Personal Planner';
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      locale: getLocaleTag(language),
      t: TRANSLATIONS[language],
      setLanguage: onChangeLanguage,
    }),
    [language, onChangeLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
