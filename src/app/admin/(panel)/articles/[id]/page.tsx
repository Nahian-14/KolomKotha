import Link from "next/link";
import { notFound } from "next/navigation";
import { adminArticle } from "@/services/admin";
import { PageHeader } from "@/components/admin/ui";
import { ArticleForm } from "@/components/admin/article-form";
import { ConfirmButton } from "@/components/admin/admin-form";
import { deleteArticleAction } from "@/app/admin/actions/content";

export default async function EditArticle({ params, searchParams }: PageProps<"/admin/articles/[id]">) {
  const { id } = await params;
  const article = await adminArticle(id);
  if (!article) notFound();
  const created = (await searchParams).created;
  return (
    <>
      <Link href="/admin/articles" className="text-sm text-muted hover:text-gold">← Journal</Link>
      <PageHeader title={article.title.en || article.title.bn} />
      {created && <p role="status" className="mb-4 text-sm text-[#9fd6b5]">Article created.</p>}
      <ArticleForm article={article} />
      <div className="mt-12 max-w-4xl border-t border-line pt-6">
        <ConfirmButton action={deleteArticleAction} fields={{ id: article.id }} label="Delete article" confirm="Delete this article permanently?" danger />
      </div>
    </>
  );
}
