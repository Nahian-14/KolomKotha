import Link from "next/link";
import type { Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { t, type ArticleDTO } from "@/types/content";

export function ArticleCard({
  article,
  lang,
  dict,
}: {
  article: ArticleDTO;
  lang: Locale;
  dict: Dictionary;
}) {
  const href = `/${lang}/journal/${article.slug}`;
  return (
    <article className="flex flex-col rounded-[var(--radius)] border border-line bg-surface p-6 transition-colors hover:border-gold/50">
      {article.cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.cover}
          alt=""
          loading="lazy"
          className="mb-4 aspect-[16/9] w-full rounded-lg object-cover"
        />
      )}
      <p className="text-xs text-gold">
        {dict.journal.type[article.type]}
        {article.publishedAt && <> · {formatDate(article.publishedAt, lang)}</>}
      </p>
      <h3 className="mt-2 text-xl leading-snug">
        <Link href={href} className="hover:text-gold">
          {t(article.title, lang)}
        </Link>
      </h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted">{t(article.excerpt, lang)}</p>
      <Link href={href} className="mt-4 text-sm text-gold hover:text-gold-soft">
        {dict.common.readMore} →
      </Link>
    </article>
  );
}
