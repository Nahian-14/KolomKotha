import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { pageAlternates } from "@/lib/seo";
import { getAuthor, getSiteSettings } from "@/services/author";
import { listArticles } from "@/services/articles";
import { getFeaturedBook, getPopularBooks, getRecentBooks } from "@/services/books";
import { listCategories } from "@/services/categories";
import { t } from "@/types/content";
import { formatNumber } from "@/lib/format";
import { BookCard } from "@/components/books/book-card";
import { CoverImage } from "@/components/books/cover-image";
import { Price } from "@/components/books/price";
import { EmptyState } from "@/components/common/empty-state";
import { Paragraphs } from "@/components/common/paragraphs";
import { SectionHeading } from "@/components/common/section-heading";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { ArticleCard } from "@/components/journal/article-card";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { alternates: pageAlternates(lang, "/") };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const h = dict.home;

  const [settings, featured, recent, popular, author, categories, articles] =
    await Promise.all([
      getSiteSettings(),
      getFeaturedBook(),
      getRecentBooks(4),
      getPopularBooks(4),
      getAuthor(),
      listCategories(),
      listArticles({ limit: 3 }),
    ]);

  const headline = t(settings.heroHeadline, lang) || h.headline;
  const subheadline = t(settings.heroSubheadline, lang) || h.subheadline;
  const noBooks = !featured;

  return (
    <>
      {/* 1. Hero */}
      <section className="py-16 sm:py-24">
        <Container className="max-w-4xl text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">{h.eyebrow}</p>
          <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl">{headline}</h1>
          <OrnamentDivider align="center" className="my-8" />
          <p className="mx-auto max-w-2xl text-base text-muted sm:text-lg">{subheadline}</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <ButtonLink href={`/${lang}/books`} size="lg">{h.ctaBooks}</ButtonLink>
            <ButtonLink href={`/${lang}/author`} variant="outline" size="lg">{h.ctaAuthor}</ButtonLink>
          </div>
        </Container>
      </section>

      {noBooks && (
        <section className="pb-8">
          <Container>
            <EmptyState title={h.emptyBooks} hint={h.emptyHint} />
          </Container>
        </section>
      )}

      {/* 2. Featured book */}
      {featured && (
        <section className="pb-20">
          <Container>
            <SectionHeading title={h.featuredTitle} />
            <div className="grid items-center gap-10 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-10 md:grid-cols-[minmax(0,260px)_1fr]">
              <Link href={`/${lang}/books/${featured.slug}`} className="mx-auto block w-full max-w-[260px]">
                <CoverImage src={featured.coverFront} title={t(featured.title, lang)} eager />
              </Link>
              <div>
                {featured.category && (
                  <p className="text-sm text-gold">{t(featured.category.name, lang)}</p>
                )}
                <h3 className="mt-2 text-3xl sm:text-4xl">{t(featured.title, lang)}</h3>
                {t(featured.subtitle, lang) && (
                  <p className="mt-2 text-muted">{t(featured.subtitle, lang)}</p>
                )}
                <p className="mt-5 line-clamp-4 max-w-xl text-muted">
                  {t(featured.shortDescription, lang) || t(featured.description, lang)}
                </p>
                <div className="mt-6">
                  <Price book={featured} lang={lang} size="lg" />
                </div>
                <ButtonLink href={`/${lang}/books/${featured.slug}`} className="mt-6">
                  {h.viewBook}
                </ButtonLink>
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* 3. Recently published */}
      {recent.length > 0 && (
        <section className="pb-20">
          <Container>
            <SectionHeading
              title={h.recentTitle}
              action={{ href: `/${lang}/books`, label: dict.common.viewAll }}
            />
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {recent.map((b) => <BookCard key={b.id} book={b} lang={lang} dict={dict} />)}
            </div>
          </Container>
        </section>
      )}

      {/* 4. Popular books */}
      {popular.length > 0 && (
        <section className="pb-20">
          <Container>
            <SectionHeading
              title={h.popularTitle}
              action={{ href: `/${lang}/books?sort=popular`, label: dict.common.viewAll }}
            />
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {popular.map((b) => <BookCard key={b.id} book={b} lang={lang} dict={dict} />)}
            </div>
          </Container>
        </section>
      )}

      {/* 5 + 6. Author introduction */}
      {author && (
        <section className="bg-surface/50 py-20">
          <Container className="grid items-center gap-10 md:grid-cols-[minmax(0,320px)_1fr]">
            <div className="mx-auto w-full max-w-[320px]">
              {author.portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={author.portrait}
                  alt={dict.author.portraitAlt}
                  loading="lazy"
                  className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover shadow-lg shadow-black/40"
                />
              ) : (
                <div
                  role="img"
                  aria-label={dict.author.portraitAlt}
                  className="flex aspect-[4/5] w-full items-center justify-center rounded-[var(--radius)] bg-gradient-to-b from-[#2d2a26] to-[#1c1b1a] ring-1 ring-line"
                >
                  <span className="font-heading text-6xl text-gold/60">
                    {t(author.name, lang).slice(0, 1)}
                  </span>
                </div>
              )}
            </div>
            <div>
              <p className="text-sm text-gold">{h.authorTitle}</p>
              <h2 className="mt-2 text-3xl sm:text-4xl">{t(author.name, lang)}</h2>
              <OrnamentDivider className="my-5" />
              <Paragraphs
                text={t(author.intro, lang) || t(author.bio, lang).split(/\n{2,}/)[0] || ""}
                className="max-w-2xl text-muted"
              />
              <ButtonLink href={`/${lang}/author`} variant="outline" className="mt-7">
                {h.authorCta}
              </ButtonLink>
            </div>
          </Container>
        </section>
      )}

      {/* 7. Browse by category */}
      {categories.length > 0 && (
        <section className="py-20">
          <Container>
            <SectionHeading title={h.categoriesTitle} />
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/${lang}/categories/${c.slug}`}
                    className="block rounded-[var(--radius)] border border-line bg-surface p-5 transition-colors hover:border-gold/60 hover:bg-surface-hover"
                  >
                    <span className="font-heading text-lg">{t(c.name, lang)}</span>
                    <span className="mt-1 block text-xs text-muted">
                      {dict.categories.booksCount.replace("{count}", formatNumber(c.bookCount, lang))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* 8. Journal */}
      {articles.length > 0 && (
        <section className="pb-20">
          <Container>
            <SectionHeading
              title={h.journalTitle}
              action={{ href: `/${lang}/journal`, label: dict.common.viewAll }}
            />
            <div className="grid gap-5 md:grid-cols-3">
              {articles.map((a) => <ArticleCard key={a.id} article={a} lang={lang} dict={dict} />)}
            </div>
          </Container>
        </section>
      )}

      {/* 9. Newsletter */}
      <section className="pb-4">
        <Container className="max-w-3xl rounded-[var(--radius)] border border-line bg-surface px-6 py-12 text-center sm:px-12">
          <h2 className="text-2xl sm:text-3xl">{dict.newsletter.title}</h2>
          <OrnamentDivider align="center" className="my-5" />
          <p className="mx-auto mb-8 max-w-xl text-sm text-muted">{dict.newsletter.body}</p>
          <NewsletterForm lang={lang} labels={dict.newsletter} messages={dict.forms} />
        </Container>
      </section>
    </>
  );
}

