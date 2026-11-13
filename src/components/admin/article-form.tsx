import { saveArticleAction } from "@/app/admin/actions/content";
import { AdminForm, BiInput, Label, adminInput } from "./admin-form";
import { FileUpload } from "./file-upload";

type Data = { id: string; slug: string; title: { bn: string; en: string }; excerpt: { bn: string; en: string }; content: { bn: string; en: string }; cover: string; type: string; status: string; publishedAt: string };

export function ArticleForm({ article }: { article?: Data }) {
  return (
    <AdminForm action={saveArticleAction} submitLabel={article ? "Save changes" : "Create article"} className="max-w-4xl">
      {article && <input type="hidden" name="id" value={article.id} />}
      <BiInput label="Title" name="title" value={article?.title} required />
      <BiInput label="Short summary" name="excerpt" value={article?.excerpt} area rows={2} />
      <BiInput label="Text" name="content" value={article?.content} area rows={14} />
      <p className="-mt-3 text-xs text-muted">Separate paragraphs with a blank line. Start a line with “## ” to make a heading.</p>
      <div className="grid gap-4 md:grid-cols-4">
        <Label label="Kind">
          <select name="type" defaultValue={article?.type ?? "essay"} className={adminInput}>
            <option value="essay">Essay</option><option value="interview">Interview</option><option value="news">News</option><option value="update">Literary update</option>
          </select>
        </Label>
        <Label label="Date"><input type="date" name="publishedAt" defaultValue={article?.publishedAt ?? ""} className={adminInput} /></Label>
        <Label label="Web address (slug)"><input name="slug" defaultValue={article?.slug ?? ""} className={adminInput} /></Label>
        <Label label="Status">
          <select name="status" defaultValue={article?.status ?? "draft"} className={adminInput}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select>
        </Label>
      </div>
      <FileUpload name="cover" label="Cover image (optional)" kind="image" initial={article?.cover ?? ""} />
    </AdminForm>
  );
}
