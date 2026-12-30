import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

export const LOCALES = ["en", "te", "hi"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "clinic_lang";

export const LOCALE_LABELS: Record<Locale, { name: string; short: string }> = {
  en: { name: "English", short: "EN" },
  te: { name: "తెలుగు", short: "తె" },
  hi: { name: "हिन्दी", short: "हि" },
};

export function parseLocale(value: string | null | undefined): Locale {
  return LOCALES.find((l) => l === value) ?? "en";
}

/** Reads the visitor's saved language: from the request cookie on the server, from document.cookie in the browser. */
export const readLocale = createIsomorphicFn()
  .server((): Locale => parseLocale(getCookie(LOCALE_COOKIE)))
  .client((): Locale => {
    const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
    return parseLocale(match?.[1]);
  });

/** Browser only. The preview iframe needs SameSite=None + Partitioned to keep the cookie. */
export function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; SameSite=None; Secure; Partitioned`;
}
