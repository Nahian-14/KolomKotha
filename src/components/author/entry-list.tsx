import type { Locale } from "@/config/site";
import { safeUrl } from "@/lib/safe-url";
import { t, type EntryDTO } from "@/types/content";

/** A simple list for education, career, awards, achievements, works and interviews. */
export function EntryList({
  entries,
  lang,
  linkLabel,
}: {
  entries: EntryDTO[];
  lang: Locale;
  linkLabel: string;
}) {
  return (
    <ul className="space-y-5">
      {entries.map((e, i) => {
        const url = safeUrl(e.url);
        return (
          <li key={i} className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-6">
            <span className="text-sm text-gold">{e.year}</span>
            <div>
              <p className="font-heading text-lg">{t(e.title, lang)}</p>
              {t(e.description, lang) && (
                <p className="mt-1 text-sm text-muted">{t(e.description, lang)}</p>
              )}
              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm text-gold hover:text-gold-soft"
                >
                  {linkLabel} ↗
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
