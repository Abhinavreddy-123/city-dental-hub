import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, type Dict } from "./dict.en";
import { te } from "./dict.te";
import { hi } from "./dict.hi";
import { saveLocale, type Locale } from "./locale";

const DICTS: Record<Locale, Dict> = { en, te, hi };

type LanguageValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dict;
  /** Translates a message the server returned in English; unknown messages pass through unchanged. */
  serverMessage: (message: string) => string;
};

const LanguageContext = createContext<LanguageValue>({
  locale: "en",
  setLocale: () => {},
  t: en,
  serverMessage: (m) => m,
});

export function translateServerMessage(locale: Locale, message: string): string {
  return DICTS[locale].serverMessages[message] ?? message;
}

/** Fills {name}-style placeholders. */
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

export function LanguageProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    saveLocale(next);
    setLocaleState(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LanguageValue>(
    () => ({
      locale,
      setLocale,
      t: DICTS[locale],
      serverMessage: (message) => translateServerMessage(locale, message),
    }),
    [locale, setLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
