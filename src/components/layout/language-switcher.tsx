"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/config/site";
import { cn } from "@/lib/utils/cn";

const labels: Record<Locale, string> = { bn: "বাংলা", en: "English" };

/**
 * Switches between /bn/... and /en/... for the current page. The proxy stores
 * the chosen locale in a cookie, so the choice persists across sessions.
 */
export function LanguageSwitcher({
  current,
  label,
}: {
  current: Locale;
  label: string;
}) {
  const pathname = usePathname();
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center rounded-full border border-line p-0.5 text-xs"
    >
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <Link
            key={locale}
            href={`/${locale}${rest ? `/${rest}` : ""}`}
            hrefLang={locale}
            lang={locale}
            aria-current={active ? "true" : undefined}
            className={cn(
              "rounded-full px-3 py-1 transition-colors",
              active
                ? "bg-gold text-bg"
                : "text-muted hover:text-ivory",
            )}
          >
            {labels[locale]}
          </Link>
        );
      })}
    </div>
  );
}
