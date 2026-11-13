import Link from "next/link";
import { adminCategories } from "@/services/admin";
import { PageHeader } from "@/components/admin/ui";
import { BookForm } from "@/components/admin/book-form";

export const metadata = { title: "Add book" };

export default async function NewBook() {
  const categories = await adminCategories();
  return (
    <>
      <Link href="/admin/books" className="text-sm text-muted hover:text-gold">← Books</Link>
      <PageHeader title="Add book" subtitle="Saved as a draft unless you choose Published." />
      <BookForm categories={categories} />
    </>
  );
}
