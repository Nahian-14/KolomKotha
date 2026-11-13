import "server-only";
import type { Locale } from "@/config/site";
import bn from "./messages/bn.json";
import en from "./messages/en.json";

/** The Bengali file defines the shape; English must match it exactly. */
export type Dictionary = typeof bn;

const dictionaries: Record<Locale, Dictionary> = {
  bn,
  en: en satisfies Dictionary,
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
