import Link from "next/link";
import { notFound } from "next/navigation";
import { adminBook, adminCategories } from "@/services/admin";
import { PageHeader } from "@/components/admin/ui";
import { BookForm } from "@/components/admin/book-form";
import { ConfirmButton } from "@/components/admin/admin-form";
import { deleteBookAction } from "@/app/admin/actions/books";

export default async function EditBook({ params, searchParams }: PageProps<"/admin/books/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const [book, categories] = await Promise.all([adminBook(id), adminCategories()]);
  if (!book) notFound();
  return (
    <>
      <Link href="/admin/books" className="text-sm text-muted hover:text-gold">← Books</Link>
      <PageHeader title={book.title.en || book.title.bn} actions={book.status === "published" ? <Link href={`/en/books/${book.slug}`} className="text-sm text-gold" target="_blank">View on site ↗</Link> : undefined} />
      {sp.created && <p role="status" className="mb-4 text-sm text-[#9fd6b5]">Book created.</p>}
      {sp.error === "has_orders" && <p role="alert" className="mb-4 rounded-lg border border-[#e58b7b]/50 p-3 text-sm text-[#e58b7b]">This book has orders or readers, so it can’t be deleted. Unpublish it instead to hide it from the shop.</p>}
      <BookForm book={book} categories={categories} />
      <div className="mt-12 max-w-4xl border-t border-line pt-6">
        <h2 className="text-lg">Delete this book</h2>
        <p className="mb-3 mt-1 text-sm text-muted">Only possible while nobody has ordered it. Otherwise unpublish it.</p>
        <ConfirmButton action={deleteBookAction} fields={{ id: book.id }} label="Delete book" confirm="Delete this book permanently?" danger />
      </div>
    </>
  );
}
