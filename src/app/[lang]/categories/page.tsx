import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import { pageAlternates } from "@/lib/seo";
import { listCategories } from "@/services/categories";
import { t } from "@/types/content";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeading } from "@/components/common/section-heading";
import { Container } from "@/components/ui/container";

export async function generateMetadata({ params }: PageProps<"/[lang]/categories">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getDictionary(lang).categories.title, alternates: pageAlternates(lang, "/categories") };
}

export default async function CategoriesPage({ params }: PageProps<"/[lang]/categories">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const categories = await listCategories();

  return (
    <Container className="py-12 sm:py-16">
      <SectionHeading as="h1" title={dict.categories.title} />
      <p className="-mt-4 mb-10 text-muted">{dict.categories.subtitle}</p>
      {categories.length === 0 ? (
        <EmptyState title={dict.categories.empty} />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/${lang}/categories/${c.slug}`}
                className="block h-full rounded-[var(--radius)] border border-line bg-surface p-7 transition-colors hover:border-gold/60 hover:bg-surface-hover"
              >
                <h2 className="text-2xl">{t(c.name, lang)}</h2>
                {t(c.description, lang) && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{t(c.description, lang)}</p>
                )}
                <p className="mt-4 text-sm text-gold">
                  {dict.categories.booksCount.replace("{count}", formatNumber(c.bookCount, lang))}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
