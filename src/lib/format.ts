import type { Locale } from "@/config/site";

const intlLocale: Record<Locale, string> = {
  bn: "bn-BD",
  en: "en-BD",
};

/** 1250 -> "১,২৫০" (bn) or "1,250" (en). */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale[locale]).format(value);
}

/**
 * Money is stored as integer minor units (poisha). 49900 -> ৳499.00
 * Never do floating-point maths on prices; convert only for display.
 */
export function formatCurrency(
  minorUnits: number,
  locale: Locale,
  currency = "BDT",
): string {
  return new Intl.NumberFormat(intlLocale[locale], {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: minorUnits % 100 === 0 ? 0 : 2,
  }).format(minorUnits / 100);
}

export function formatDate(
  date: Date | string | number,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { dateStyle: "long" },
): string {
  return new Intl.DateTimeFormat(intlLocale[locale], options).format(
    new Date(date),
  );
}
