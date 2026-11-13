import { adminCategories } from "@/services/admin";
import { PageHeader, Card } from "@/components/admin/ui";
import { AdminForm, BiInput, ConfirmButton, Label, adminInput } from "@/components/admin/admin-form";
import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/actions/content";

export const metadata = { title: "Categories" };

type Cat = Awaited<ReturnType<typeof adminCategories>>[number];
function CategoryFields({ c }: { c?: Cat }) {
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <BiInput label="Name" name="name" value={c?.name} required />
      <BiInput label="Description (optional)" name="description" value={c?.description} area rows={2} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Label label="Web address (slug)" hint="Empty = made from the English name."><input name="slug" defaultValue={c?.slug ?? ""} className={adminInput} /></Label>
        <Label label="Order (smaller shows first)"><input name="order" inputMode="numeric" defaultValue={c?.order ?? 0} className={adminInput} /></Label>
      </div>
    </>
  );
}

export default async function CategoriesAdmin({ searchParams }: PageProps<"/admin/categories">) {
  const cats = await adminCategories();
  const err = (await searchParams).error;
  return (
    <>
      <PageHeader title="Categories" subtitle="Used to group books on the shop pages." />
      {err === "in_use" && <p role="alert" className="mb-4 rounded-lg border border-[#e58b7b]/50 p-3 text-sm text-[#e58b7b]">That category still has books. Move or edit those books first.</p>}
      <Card title="Add a category" className="mb-8 max-w-3xl">
        <AdminForm action={saveCategoryAction} submitLabel="Add category"><CategoryFields /></AdminForm>
      </Card>
      <div className="max-w-3xl space-y-3">
        {cats.length === 0 && <p className="text-sm text-muted">No categories yet.</p>}
        {cats.map((c) => (
          <details key={c.id} className="rounded-xl border border-line bg-surface p-4">
            <summary className="cursor-pointer text-sm">{c.name.en || c.name.bn} <span className="text-muted">· {c.books} book{c.books === 1 ? "" : "s"} · /{c.slug}</span></summary>
            <div className="mt-4 space-y-4">
              <AdminForm action={saveCategoryAction}><CategoryFields c={c} /></AdminForm>
              <ConfirmButton action={deleteCategoryAction} fields={{ id: c.id }} label="Delete" confirm="Delete this category?" danger />
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
