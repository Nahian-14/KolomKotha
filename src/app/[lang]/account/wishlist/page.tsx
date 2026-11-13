import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Book } from "@/models/book";
import { dbReady } from "@/services/commerce";
import { listWishlistBookIds } from "@/services/engagement";
import { getCategoryMap } from "@/services/categories";
import { toBookDTO } from "@/services/mappers";
import type { BookDTO } from "@/types/content";
import { BookCard } from "@/components/books/book-card";
import { EmptyState } from "@/components/common/empty-state";

export default async function WishlistPage({ params }: PageProps<"/[lang]/account/wishlist">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account/wishlist`);
  const dict = getDictionary(lang);

  let books: BookDTO[] = [];
  if (dbReady()) {
    const ids = await listWishlistBookIds(user.id);
    if (ids.length) {
      await connectToDatabase();
      const [docs, cats] = await Promise.all([Book.find({ _id: { $in: ids }, status: "published" }).lean(), getCategoryMap()]);
      const order = new Map(ids.map((id, i) => [id, i]));
      books = docs.map((d) => toBookDTO(d, cats)).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
  }

  return (
    <div>
      <h1 className="mb-8 text-3xl">{dict.wishlist.title}</h1>
      {books.length === 0 ? (
        <EmptyState title={dict.wishlist.empty} hint={dict.wishlist.emptyHint} />
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
          {books.map((b) => <BookCard key={b.id} book={b} lang={lang} dict={dict} />)}
        </div>
      )}
    </div>
  );
}
