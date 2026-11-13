import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { formatDate, formatNumber } from "@/lib/format";
import { listLibrary } from "@/services/commerce";
import { t } from "@/types/content";
import { CoverImage } from "@/components/books/cover-image";
import { EmptyState } from "@/components/common/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { robots: { index: false } };

export default async function LibraryPage({ params }: PageProps<"/[lang]/library">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/library`);
  const dict = getDictionary(lang);
  const l = dict.library;
  const items = await listLibrary(user.id);

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="text-3xl sm:text-4xl">{l.title}</h1>
      <p className="mb-10 mt-2 text-muted">{l.subtitle}</p>

      {items.length === 0 ? (
        <div className="space-y-6">
          <EmptyState title={l.empty} hint={l.emptyHint} />
          <ButtonLink href={`/${lang}/books`} variant="outline">{l.browse}</ButtonLink>
        </div>
      ) : (
        <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const title = t(item.book.title, lang);
            return (
              <li key={item.book.id} className="flex gap-5 rounded-[var(--radius)] border border-line bg-surface p-5">
                <Link href={`/${lang}/books/${item.book.slug}`} className="w-24 shrink-0 sm:w-28">
                  <CoverImage src={item.book.coverFront} title={title} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h2 className="line-clamp-2 text-lg leading-snug">
                    <Link href={`/${lang}/books/${item.book.slug}`} className="hover:text-gold">{title}</Link>
                  </h2>
                  <p className="mt-1 text-xs text-muted">{l.purchasedOn} {formatDate(item.grantedAt, lang)} · {l.source[item.source]}</p>

                  <div className="mt-3" aria-label={l.progress.replace("{percent}", formatNumber(item.progress, lang))}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full bg-gold" style={{ width: `${item.progress}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted">{l.progress.replace("{percent}", formatNumber(item.progress, lang))}</p>
                  </div>

                  {item.book.hasEpub ? (
                    <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
                      <ButtonLink href={`/${lang}/read/${item.book.slug}`} size="sm">{item.progress > 0 ? l.continue : l.read}</ButtonLink>
                      {item.downloadsLeft > 0 ? (
                        <a href={`/api/books/${item.book.slug}/download`} className="text-sm text-gold hover:text-gold-soft" title={l.downloadsLeft.replace("{count}", formatNumber(item.downloadsLeft, lang))}>
                          {l.download}
                        </a>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-auto pt-4 text-xs text-muted">{l.noEpub}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
