import type { Locale } from "@/config/site";
import { t, type EntryDTO } from "@/types/content";

export function Timeline({ entries, lang }: { entries: EntryDTO[]; lang: Locale }) {
  return (
    <ol className="relative ml-2 border-l border-gold/40 pl-8">
      {entries.map((e, i) => (
        <li key={i} className="relative pb-8 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute -left-[37px] top-2 h-2.5 w-2.5 rotate-45 bg-gold"
          />
          <p className="text-sm text-gold">{e.year}</p>
          <p className="font-heading text-lg">{t(e.title, lang)}</p>
          {t(e.description, lang) && (
            <p className="mt-1 text-sm text-muted">{t(e.description, lang)}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
