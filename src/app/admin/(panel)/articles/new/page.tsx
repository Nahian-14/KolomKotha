import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { ArticleForm } from "@/components/admin/article-form";

export const metadata = { title: "New article" };

export default function NewArticle() {
  return (
    <>
      <Link href="/admin/articles" className="text-sm text-muted hover:text-gold">← Journal</Link>
      <PageHeader title="New article" />
      <ArticleForm />
    </>
  );
}
