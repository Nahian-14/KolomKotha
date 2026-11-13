export const locales = ["bn", "en"] as const;
export type Locale = (typeof locales)[number];

/** Bengali is the default language of the site. */
export const defaultLocale: Locale = "bn";

/** Cookie used to remember the visitor's language between sessions. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const siteConfig = {
  name: { bn: "কলমকথা", en: "KOLOMKOTHA" },
  currency: "BDT",
  /** Public base URL. Set NEXT_PUBLIC_APP_URL in production. */
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
} as const;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
