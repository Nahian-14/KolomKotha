import Link from "next/link";
import { adminReviews } from "@/services/admin";
import { Badge, PageHeader, when } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/admin-form";
import { moderateReviewAction } from "@/app/admin/actions/people";

export const metadata = { title: "Reviews" };
const TABS = ["pending", "approved", "rejected", "all"];

export default async function ReviewsAdmin({ searchParams }: PageProps<"/admin/reviews">) {
  const s = (await searchParams).status;
  const status = (Array.isArray(s) ? s[0] : s) ?? "pending";
  const reviews = await adminReviews(status);
  return (
    <>
      <PageHeader title="Reviews" subtitle="Only readers who own a book can review it. Reviews appear on the site once approved." />
      <div className="mb-5 flex gap-2">
        {TABS.map((t) => <Link key={t} href={`?status=${t}`} className={`rounded-full border px-3 py-1 text-xs capitalize ${status === t ? "border-gold text-gold-soft" : "border-line text-muted hover:border-gold"}`}>{t}</Link>)}
      </div>
      {reviews.length === 0 ? <p className="text-sm text-muted">Nothing here.</p> : (
        <ul className="space-y-4">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm"><span className="text-gold">{"★".repeat(r.rating)}</span> · {r.book.en || r.book.bn} · <span className="text-muted">{r.user}</span></p>
                <Badge value={r.status} />
              </div>
              {r.text && <p className="mt-2 whitespace-pre-line text-sm">{r.text}</p>}
              <p className="mt-1 text-xs text-muted">{when(r.when)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {r.status !== "approved" && <ConfirmButton action={moderateReviewAction} fields={{ id: r.id, op: "approve" }} label="Approve" />}
                {r.status !== "rejected" && <ConfirmButton action={moderateReviewAction} fields={{ id: r.id, op: "reject" }} label="Reject" />}
                <ConfirmButton action={moderateReviewAction} fields={{ id: r.id, op: "delete" }} label="Delete" confirm="Delete this review?" danger />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
