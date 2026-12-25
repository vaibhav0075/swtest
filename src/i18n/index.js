import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './locales/en';
import hi from './locales/hi';

export const DEFAULT_LANGUAGE = 'en';
const STORAGE_KEY = 'app_language';
const SUPPORTED = ['en', 'hi'];

const dictionaries = { en, hi };

const LanguageContext = createContext(null);

const resolve = (dict, key) =>
  key.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), dict);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(DEFAULT_LANGUAGE);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (mounted && SUPPORTED.includes(stored)) {
          setLanguageState(stored);
        }
      } catch (e) {
        // ignore, keep default
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (lang) => {
    const next = SUPPORTED.includes(lang) ? lang : DEFAULT_LANGUAGE;
    setLanguageState(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, next);
    } catch (e) {
      // ignore persistence errors
    }
  }, []);

  const t = useCallback(
    (key, params) => {
      const dict = dictionaries[language] || dictionaries.en;
      let value = resolve(dict, key);
      if (typeof value !== 'string') {
        value = resolve(dictionaries.en, key);
      }
      if (typeof value !== 'string') {
        return key;
      }
      if (params) {
        value = value.replace(/\{(\w+)\}/g, (match, name) =>
          params[name] !== undefined ? String(params[name]) : match
        );
      }
      return value;
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslation() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: DEFAULT_LANGUAGE,
      setLanguage: () => {},
      t: (key) => key,
    };
  }
  return ctx;
}

export default { LanguageProvider, useTranslation, DEFAULT_LANGUAGE };
