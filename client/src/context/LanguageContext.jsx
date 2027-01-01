import { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('ssf_lang') || 'mr');

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = (nextLang) => {
    const target = nextLang || (lang === 'mr' ? 'en' : 'mr');
    setLang(target);
    localStorage.setItem('ssf_lang', target);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang: toggleLang, isMr: lang === 'mr' }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
