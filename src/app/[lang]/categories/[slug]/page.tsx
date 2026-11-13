import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import { pageAlternates } from "@/lib/seo";
import { parseBookQuery } from "@/lib/validation/book-query";
import { listBooks } from "@/services/books";
import { getCategoryBySlug } from "@/services/categories";
import { t } from "@/types/content";
import { BookCard } from "@/components/books/book-card";
import { EmptyState } from "@/components/common/empty-state";
import { Pagination } from "@/components/common/pagination";
import { SectionHeading } from "@/components/common/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

function decode(v: string) {
  try { return decodeURIComponent(v).toLowerCase(); } catch { return v; }
}

export async function generateMetadata({ params }: PageProps<"/[lang]/categories/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const category = await getCategoryBySlug(decode(slug));
  if (!category) return {};
  return {
    title: t(category.name, lang),
    description: t(category.description, lang) || undefined,
    alternates: pageAlternates(lang, `/categories/${category.slug}`),
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<"/[lang]/categories/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const category = await getCategoryBySlug(decode(slug));
  if (!category) notFound();

  const dict = getDictionary(lang);
  const { page } = parseBookQuery(await searchParams);
  const result = await listBooks({ category: category.slug, sort: "newest", page, pageSize: 12 });

  return (
    <Container className="py-12 sm:py-16">
      <SectionHeading as="h1" title={t(category.name, lang)} />
      {t(category.description, lang) && (
        <p className="-mt-4 mb-8 max-w-2xl text-muted">{t(category.description, lang)}</p>
      )}
      {result.items.length === 0 ? (
        <EmptyState title={dict.categories.inCategory} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {result.items.map((b) => <BookCard key={b.id} book={b} lang={lang} dict={dict} />)}
          </div>
          <Pagination
            basePath={`/${lang}/categories/${category.slug}`}
            params={{}}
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
      )}
      <div className="mt-12">
        <ButtonLink href={`/${lang}/books`} variant="outline">{dict.categories.allBooks}</ButtonLink>
      </div>
    </Container>
  );
}
