import type { Metadata } from "next";
import { locales, siteConfig, type Locale } from "@/config/site";

/** Canonical + hreflang alternates for a page path like "/books/my-book". */
export function pageAlternates(lang: Locale, path = ""): Metadata["alternates"] {
  const suffix = path === "/" ? "" : path;
  return {
    canonical: `/${lang}${suffix}`,
    languages: Object.fromEntries(locales.map((l) => [l, `/${l}${suffix}`])),
  };
}

export const absoluteUrl = (path: string) => new URL(path, siteConfig.url).toString();
