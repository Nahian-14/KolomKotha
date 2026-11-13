import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/lib/auth/session";
import { dataMode } from "@/lib/db/mode";
import { getBookBySlug } from "@/services/books";
import { hasAccess } from "@/services/commerce";
import { getReaderData } from "@/services/reader";
import { t } from "@/types/content";
import { EpubReader } from "@/components/reader/epub-reader";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ReadPage({ params, searchParams }: PageProps<"/[lang]/read/[slug]">) {
  const { lang, slug } = await params;
  const sp = await searchParams;
  if (!isLocale(lang)) notFound();
  const book = await getBookBySlug(slug);
  if (!book) notFound();

  const wantsSample = sp.sample === "1";
  const bookPath = `/${lang}/books/${book.slug}`;
  const user = await getCurrentUser();
  let mode: "full" | "sample" = "full";

  if (wantsSample) {
    if (!book.hasSample) redirect(bookPath);
    mode = "sample";
  } else {
    if (!user) redirect(`/${lang}/login?next=${encodeURIComponent(`/${lang}/read/${book.slug}`)}`);
    // Sample (dev) mode has no entitlements; the fake user may open the placeholder book.
    const allowed = dataMode() === "sample" ? true : await hasAccess(user.id, book.id);
    if (!allowed || !book.hasEpub) redirect(bookPath);
  }

  const data = mode === "full" && user ? await getReaderData(user.id, book.id) : { progress: null, bookmarks: [], highlights: [] };
  const dict = getDictionary(lang);

  return (
    <EpubReader
      lang={lang}
      slug={book.slug}
      title={t(book.title, lang)}
      src={`/api/books/${book.slug}/${mode === "sample" ? "sample" : "epub"}`}
      backHref={bookPath}
      persist={mode === "full" && dataMode() === "database"}
      sample={mode === "sample"}
      labels={dict.reader}
      initial={data}
    />
  );
}
