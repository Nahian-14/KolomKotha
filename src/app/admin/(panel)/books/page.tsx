import Link from "next/link";
import { adminBooks } from "@/services/admin";
import { Badge, PageHeader, Table, linkBtn, taka } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/admin-form";
import { togglePublishAction } from "@/app/admin/actions/books";

export const metadata = { title: "Books" };

export default async function BooksAdmin() {
  const books = await adminBooks();
  return (
    <>
      <PageHeader title="Books" subtitle={`${books.length} total`} actions={<Link href="/admin/books/new" className={linkBtn}>Add book</Link>} />
      <Table head={["Title", "Category", "Price", "File", "Sold", "Status", ""]} empty={books.length ? undefined : "No books yet. Add the first one."}>
        {books.map((b) => (
          <tr key={b.id}>
            <td className="px-4 py-3"><Link href={`/admin/books/${b.id}`} className="hover:text-gold">{b.title.en || b.title.bn}</Link>{b.featured && <span className="ml-2 text-xs text-gold">★ featured</span>}</td>
            <td className="px-4 py-3 text-muted">{b.category || "—"}</td>
            <td className="px-4 py-3">{b.price === 0 ? "Free" : b.discountPrice != null ? <>{taka(b.discountPrice)} <s className="text-muted">{taka(b.price)}</s></> : taka(b.price)}</td>
            <td className="px-4 py-3">{b.hasEpub ? "EPUB ✓" : <span className="text-muted">none</span>}</td>
            <td className="px-4 py-3">{b.sales}</td>
            <td className="px-4 py-3"><Badge value={b.status} /></td>
            <td className="px-4 py-3 text-right">
              <ConfirmButton action={togglePublishAction} fields={{ id: b.id }} label={b.status === "published" ? "Unpublish" : "Publish"} confirm={b.status === "published" ? "Hide this book from the site?" : undefined} />
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
