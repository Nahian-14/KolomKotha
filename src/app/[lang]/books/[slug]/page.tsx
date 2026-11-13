import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heart } from "lucide-react";
import { isLocale, siteConfig } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate, formatNumber } from "@/lib/format";
import { absoluteUrl, pageAlternates } from "@/lib/seo";
import { getCurrentUser } from "@/lib/auth/session";
import { requestBook } from "@/app/actions/orders";
import { toggleWishlistAction } from "@/app/actions/engagement";
import { getBookUserState, getRatingSummary, listApprovedReviews } from "@/services/engagement";
import { ReviewForm } from "@/components/books/review-form";
import { ButtonLink } from "@/components/ui/button";
import { getAuthor } from "@/services/author";
import { getBookBySlug, getRelatedBooks } from "@/services/books";
import { t } from "@/types/content";
import { BookCard } from "@/components/books/book-card";
import { CoverImage } from "@/components/books/cover-image";
import { Price } from "@/components/books/price";
import { JsonLd } from "@/components/common/json-ld";
import { Paragraphs } from "@/components/common/paragraphs";
import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/books/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const book = await getBookBySlug(slug);
  if (!book) return {};
  const title = t(book.title, lang);
  const description = t(book.shortDescription, lang) || t(book.description, lang).slice(0, 160);
  return {
    title,
    description,
    alternates: pageAlternates(lang, `/books/${book.slug}`),
    openGraph: {
      type: "book",
      title,
      description,
      images: book.coverFront ? [{ url: absoluteUrl(book.coverFront) }] : undefined,
    },
  };
}

export default async function BookPage({ params, searchParams }: PageProps<"/[lang]/books/[slug]">) {
  const { lang, slug } = await params;
  const sp = await searchParams;
  if (!isLocale(lang)) notFound();
  const book = await getBookBySlug(slug);
  if (!book) notFound();

  const dict = getDictionary(lang);
  const d = dict.book;
  const user = await getCurrentUser();
  const [related, author, rating, reviews, state] = await Promise.all([
    getRelatedBooks(book, 4),
    getAuthor(),
    getRatingSummary(book.id),
    listApprovedReviews(book.id),
    user ? getBookUserState(user.id, book.id) : Promise.resolve({ owned: false, openOrderNumber: null, inWishlist: false, myReview: null }),
  ]);
  const rv = dict.reviews;
  const orderError = typeof sp.orderError === "string" ? sp.orderError : "";
  const orderErrorMsg = (d.orderErrors as Record<string, string>)[orderError];
  const isFree = book.effectivePrice === 0;

  const title = t(book.title, lang);
  const available = book.availability === "available";
  const availabilityLabel = {
    available: d.available,
    coming_soon: d.comingSoon,
    unavailable: d.unavailable,
  }[book.availability];

  const facts: [string, string][] = [
    [d.publisher, book.publisher ?? ""],
    [d.pages, book.pages ? formatNumber(book.pages, lang) : ""],
    [d.language, book.language === "bn" ? dict.books.langBn : dict.books.langEn],
    [d.published, book.publishedAt ? formatDate(book.publishedAt, lang) : ""],
    [d.category, book.category ? t(book.category.name, lang) : ""],
    [d.availability, availabilityLabel],
  ];

  return (
    <Container className="py-10 sm:py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Book",
          name: title,
          inLanguage: book.language,
          url: absoluteUrl(`/${lang}/books/${book.slug}`),
          image: book.coverFront ? absoluteUrl(book.coverFront) : undefined,
          description: t(book.description, lang) || undefined,
          author: author ? { "@type": "Person", name: t(author.name, lang) } : undefined,
          publisher: book.publisher ? { "@type": "Organization", name: book.publisher } : undefined,
          numberOfPages: book.pages ?? undefined,
          datePublished: book.publishedAt ?? undefined,
          aggregateRating: rating.count > 0 ? { "@type": "AggregateRating", ratingValue: rating.average, reviewCount: rating.count } : undefined,
          offers: {
            "@type": "Offer",
            price: (book.effectivePrice / 100).toFixed(2),
            priceCurrency: siteConfig.currency,
            availability: available
              ? "https://schema.org/InStock"
              : book.availability === "coming_soon"
                ? "https://schema.org/PreOrder"
                : "https://schema.org/OutOfStock",
          },
        }}
      />

      <Link href={`/${lang}/books`} className="text-sm text-muted hover:text-gold">
        ← {d.back}
      </Link>

      <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,340px)_1fr] lg:gap-16">
        <div className="mx-auto w-full max-w-[340px] space-y-4">
          <CoverImage src={book.coverFront} title={title} eager />
          {book.coverBack && (
            <CoverImage src={book.coverBack} title={`${title} (${d.backCover})`} className="max-w-[160px]" />
          )}
        </div>

        <div>
          {book.category && <p className="text-sm text-gold">{t(book.category.name, lang)}</p>}
          <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl">{title}</h1>
          {t(book.subtitle, lang) && <p className="mt-2 text-lg text-muted">{t(book.subtitle, lang)}</p>}
          {author && (
            <p className="mt-4 text-sm text-muted">
              {d.by}{" "}
              <Link href={`/${lang}/author`} className="text-ivory hover:text-gold">
                {t(author.name, lang)}
              </Link>
            </p>
          )}
          <OrnamentDivider className="my-6" />

          <Price book={book} lang={lang} size="lg" />
          <p className="mt-2 text-sm text-muted">
            {availabilityLabel}
            {book.hasSample && <> · {d.sampleAvailable}</>}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {state.owned ? (
              <>
                <p className="w-full text-sm text-gold-soft">{d.owned}</p>
                {book.hasEpub && <ButtonLink href={`/${lang}/read/${book.slug}`}>{d.readOnline}</ButtonLink>}
                {book.hasEpub && <ButtonLink href={`/api/books/${book.slug}/download`} variant="outline">{d.downloadEpub}</ButtonLink>}
              </>
            ) : state.openOrderNumber ? (
              <ButtonLink href={`/${lang}/account/orders/${state.openOrderNumber}`}>{d.viewOrder}</ButtonLink>
            ) : !available ? null : user ? (
              <form action={requestBook}>
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="slug" value={book.slug} />
                <Button type="submit">{isFree ? d.free_get : d.orderNow}</Button>
              </form>
            ) : (
              <ButtonLink href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/books/${book.slug}`)}`}>{d.loginToOrder}</ButtonLink>
            )}
            {user && (
              <form action={toggleWishlistAction}>
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="slug" value={book.slug} />
                <Button type="submit" variant="ghost">
                  <Heart size={16} fill={state.inWishlist ? "currentColor" : "none"} /> {state.inWishlist ? d.inWishlist : d.addToWishlist}
                </Button>
              </form>
            )}
            {book.hasSample && (
              <ButtonLink href={`/${lang}/read/${book.slug}?sample=1`} variant="ghost">{d.readSample}</ButtonLink>
            )}
          </div>
          {orderErrorMsg && <p role="alert" className="mt-3 text-sm text-[#e58b7b]">{orderErrorMsg}</p>}

          {(t(book.description, lang)) && (
            <section className="mt-10">
              <h2 className="text-xl">{d.about}</h2>
              <Paragraphs text={t(book.description, lang)} className="mt-3 max-w-2xl text-muted" />
            </section>
          )}

          <section className="mt-10">
            <h2 className="text-xl">{d.details}</h2>
            <dl className="mt-4 grid max-w-xl grid-cols-[auto_1fr] gap-x-8 gap-y-2.5 text-sm">
              {facts
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-muted">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <section className="mt-10">
            <h2 className="text-xl">{d.reviews}</h2>
            {rating.count > 0 && (
              <p className="mt-2 text-sm text-gold-soft">
                {rv.average}: {formatNumber(rating.average, lang)} {rv.outOf} · {rv.count.replace("{count}", formatNumber(rating.count, lang))}
              </p>
            )}
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{d.noReviews}</p>
            ) : (
              <ul className="mt-4 max-w-2xl space-y-5">
                {reviews.map((r) => (
                  <li key={r.id} className="border-b border-line pb-4">
                    <p className="text-gold" aria-label={`${r.rating}/5`}>{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></p>
                    {r.text && <p className="mt-1 whitespace-pre-line text-sm">{r.text}</p>}
                    <p className="mt-1 text-xs text-muted">{r.authorName} · {formatDate(r.createdAt, lang)}</p>
                  </li>
                ))}
              </ul>
            )}
            {state.owned ? (
              <>
                {state.myReview?.status === "pending" && <p className="mt-4 text-xs text-muted">{rv.pending}</p>}
                <ReviewForm lang={lang} slug={book.slug} labels={rv} messages={dict.forms} defaults={{ rating: state.myReview?.rating ?? 5, text: state.myReview?.text ?? "" }} />
              </>
            ) : (
              <p className="mt-4 text-xs text-muted">{rv.ownersOnly}</p>
            )}
          </section>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <SectionHeading title={d.related} />
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {related.map((b) => <BookCard key={b.id} book={b} lang={lang} dict={dict} />)}
          </div>
        </section>
      )}
    </Container>
  );
}
