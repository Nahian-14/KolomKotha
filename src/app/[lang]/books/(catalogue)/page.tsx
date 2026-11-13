import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import { pageAlternates } from "@/lib/seo";
import { parseBookQuery } from "@/lib/validation/book-query";
import { listBooks } from "@/services/books";
import { listCategories } from "@/services/categories";
import { t } from "@/types/content";
import { BookCard } from "@/components/books/book-card";
import { EmptyState } from "@/components/common/empty-state";
import { Pagination } from "@/components/common/pagination";
import { SectionHeading } from "@/components/common/section-heading";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { inputClass } from "@/components/forms/form-fields";

export async function generateMetadata({ params }: PageProps<"/[lang]/books">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getDictionary(lang).books.title, alternates: pageAlternates(lang, "/books") };
}

export default async function BooksPage({
  params,
  searchParams,
}: PageProps<"/[lang]/books">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const b = dict.books;

  const query = parseBookQuery(await searchParams);
  const [result, categories] = await Promise.all([listBooks(query), listCategories()]);
  const filtering = Boolean(query.q || query.category || query.language);

  const sorts = [
    ["newest", b.sortNewest],
    ["price_asc", b.sortPriceAsc],
    ["price_desc", b.sortPriceDesc],
    ["popular", b.sortPopular],
  ] as const;

  return (
    <Container className="py-12 sm:py-16">
      <SectionHeading as="h1" title={b.title} />
      <p className="-mt-4 mb-8 text-muted">{b.subtitle}</p>

      {/* A plain GET form: works without JavaScript and gives shareable URLs. */}
      <form
        method="get"
        role="search"
        aria-label={b.searchLabel}
        className="mb-10 grid gap-4 rounded-[var(--radius)] border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      >
        <div>
          <label htmlFor="q" className="mb-1.5 block text-xs text-muted">{b.searchLabel}</label>
          <input id="q" name="q" type="search" maxLength={100} defaultValue={query.q ?? ""} placeholder={b.searchPlaceholder} className={inputClass} />
        </div>
        <div>
          <label htmlFor="category" className="mb-1.5 block text-xs text-muted">{b.category}</label>
          <select id="category" name="category" defaultValue={query.category ?? ""} className={inputClass}>
            <option value="">{b.allCategories}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{t(c.name, lang)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="language" className="mb-1.5 block text-xs text-muted">{b.language}</label>
          <select id="language" name="language" defaultValue={query.language ?? ""} className={inputClass}>
            <option value="">{b.allLanguages}</option>
            <option value="bn">{b.langBn}</option>
            <option value="en">{b.langEn}</option>
          </select>
        </div>
        <div>
          <label htmlFor="sort" className="mb-1.5 block text-xs text-muted">{b.sort}</label>
          <select id="sort" name="sort" defaultValue={query.sort} className={inputClass}>
            {sorts.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" className="h-[42px]">{b.apply}</Button>
          {(filtering || query.sort !== "newest") && (
            <ButtonLink href={`/${lang}/books`} variant="ghost" className="h-[42px]">{b.reset}</ButtonLink>
          )}
        </div>
      </form>

      {result.items.length > 0 ? (
        <>
          <p className="mb-6 text-sm text-muted" aria-live="polite">
            {b.results.replace("{count}", formatNumber(result.total, lang))}
          </p>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {result.items.map((book) => (
              <BookCard key={book.id} book={book} lang={lang} dict={dict} />
            ))}
          </div>
          <Pagination
            basePath={`/${lang}/books`}
            params={{
              q: query.q,
              category: query.category,
              language: query.language,
              sort: query.sort === "newest" ? undefined : query.sort,
            }}
            page={result.page}
            totalPages={result.totalPages}
            labels={{
              previous: dict.common.previous,
              next: dict.common.next,
              status: dict.common.page
                .replace("{current}", formatNumber(result.page, lang))
                .replace("{total}", formatNumber(result.totalPages, lang)),
            }}
          />
        </>
      ) : (
        <EmptyState
          title={filtering ? b.empty : b.noBooksYet}
          hint={filtering ? b.emptyHint : dict.home.emptyHint}
        />
      )}
    </Container>
  );
}
