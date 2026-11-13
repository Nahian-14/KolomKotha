import { saveBookAction } from "@/app/admin/actions/books";
import { fromMinor } from "@/lib/admin/form";
import { AdminForm, BiInput, Label, adminInput } from "./admin-form";
import { FileUpload } from "./file-upload";

type BookData = {
  id: string; slug: string; title: { bn: string; en: string }; subtitle: { bn: string; en: string }; shortDescription: { bn: string; en: string }; description: { bn: string; en: string };
  category: string; language: string; coverFront: string; coverBack: string; price: number; discountPrice: number | null; publishedAt: string; publisher: string; pages: number | null;
  availability: string; status: string; featured: boolean; hasSample: boolean; epubPath: string; samplePath: string;
};

export function BookForm({ book, categories }: { book?: BookData; categories: { id: string; name: { bn: string; en: string } }[] }) {
  return (
    <AdminForm action={saveBookAction} submitLabel={book ? "Save changes" : "Create book"} className="max-w-4xl">
      {book && <input type="hidden" name="id" value={book.id} />}
      <BiInput label="Title" name="title" value={book?.title} required />
      <BiInput label="Subtitle (optional)" name="subtitle" value={book?.subtitle} />
      <BiInput label="Short description (shown on cards)" name="shortDescription" value={book?.shortDescription} area rows={2} />
      <BiInput label="Full description" name="description" value={book?.description} area rows={7} />

      <div className="grid gap-4 md:grid-cols-3">
        <Label label="Price (৳)" hint="0 makes it a free book."><input name="price" required inputMode="decimal" defaultValue={book ? fromMinor(book.price) : ""} className={adminInput} /></Label>
        <Label label="Offer price (৳, optional)"><input name="discountPrice" inputMode="decimal" defaultValue={fromMinor(book?.discountPrice)} className={adminInput} /></Label>
        <Label label="Web address (slug)" hint="Leave empty to create it from the English title."><input name="slug" defaultValue={book?.slug ?? ""} className={adminInput} /></Label>
        <Label label="Category">
          <select name="category" defaultValue={book?.category ?? ""} className={adminInput}>
            <option value="">— none —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name.en || c.name.bn}</option>)}
          </select>
        </Label>
        <Label label="Book language">
          <select name="language" defaultValue={book?.language ?? "bn"} className={adminInput}><option value="bn">Bengali</option><option value="en">English</option></select>
        </Label>
        <Label label="Publication date"><input type="date" name="publishedAt" defaultValue={book?.publishedAt ?? ""} className={adminInput} /></Label>
        <Label label="Publisher"><input name="publisher" defaultValue={book?.publisher ?? ""} className={adminInput} /></Label>
        <Label label="Pages"><input name="pages" inputMode="numeric" defaultValue={book?.pages ?? ""} className={adminInput} /></Label>
        <Label label="Availability">
          <select name="availability" defaultValue={book?.availability ?? "available"} className={adminInput}>
            <option value="available">Available</option><option value="coming_soon">Coming soon</option><option value="unavailable">Unavailable</option>
          </select>
        </Label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <FileUpload name="coverFront" label="Front cover" kind="image" initial={book?.coverFront ?? ""} hint="JPG, PNG or WebP, up to 3 MB. Portrait (2:3) looks best." />
        <FileUpload name="coverBack" label="Back cover (optional)" kind="image" initial={book?.coverBack ?? ""} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <FileUpload name="epubPath" label="Book file (EPUB)" kind="epub" initial={book?.epubPath ?? ""} hint="Up to 30 MB. Private: only readers who bought the book can open it. Checked when uploaded." />
        <FileUpload name="samplePath" label="Free sample (EPUB, optional)" kind="epub" initial={book?.samplePath ?? ""} hint="Anyone can read this without signing in." />
      </div>

      <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="hasSample" defaultChecked={book?.hasSample} className="accent-[#b69a6a]" /> Offer a free sample</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={book?.featured} className="accent-[#b69a6a]" /> Featured on the home page</label>
        <label className="flex items-center gap-2">Status
          <select name="status" defaultValue={book?.status ?? "draft"} className={`${adminInput} w-auto`}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select>
        </label>
      </div>
    </AdminForm>
  );
}
