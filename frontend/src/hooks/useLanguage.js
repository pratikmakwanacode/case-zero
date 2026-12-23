import { createContext, createElement, useCallback, useContext, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.js';

const STORAGE_KEY = 'casezero_lang';
const LanguageContext = createContext(null);

function readStoredLanguage() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val && TRANSLATIONS[val] ? val : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => readStoredLanguage());

  const setLang = useCallback((nextLang) => {
    if (!TRANSLATIONS[nextLang]) return;
    setLangState(nextLang);
    try {
      localStorage.setItem(STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const t = useCallback(
    (key, fallback) => {
      return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en?.[key] ?? fallback ?? key;
    },
    [lang],
  );

  return createElement(LanguageContext.Provider, { value: { lang, setLang, t } }, children);
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      t: (key, fallback) => TRANSLATIONS.en?.[key] ?? fallback ?? key,
    };
  }
  return ctx;
}
