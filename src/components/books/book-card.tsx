import Link from "next/link";
import type { Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import { t, type BookDTO } from "@/types/content";
import { CoverImage } from "./cover-image";
import { discountPercent, Price } from "./price";

export function BookCard({
  book,
  lang,
  dict,
}: {
  book: BookDTO;
  lang: Locale;
  dict: Dictionary;
}) {
  const title = t(book.title, lang);
  const percent = discountPercent(book);

  return (
    <article className="group flex flex-col">
      <Link href={`/${lang}/books/${book.slug}`} className="relative block" aria-label={title}>
        <CoverImage
          src={book.coverFront}
          title={title}
          className="transition-transform duration-300 group-hover:-translate-y-1"
        />
        {percent > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-gold px-2.5 py-0.5 text-xs font-medium text-bg">
            {dict.books.discount.replace("{percent}", formatNumber(percent, lang))}
          </span>
        )}
      </Link>
      <div className="mt-4 flex flex-1 flex-col">
        {book.category && (
          <p className="text-xs text-gold">{t(book.category.name, lang)}</p>
        )}
        <h3 className="mt-1 text-lg leading-snug">
          <Link href={`/${lang}/books/${book.slug}`} className="hover:text-gold">
            {title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted">
          {t(book.shortDescription, lang)}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <Price book={book} lang={lang} />
          <Link
            href={`/${lang}/books/${book.slug}`}
            className="text-sm text-gold hover:text-gold-soft"
          >
            {dict.common.viewDetails}
          </Link>
        </div>
      </div>
    </article>
  );
}
