import Link from "next/link";
import { adminOrders } from "@/services/admin";
import { DownloadLink } from "@/components/admin/download-link";
import { Badge, PageHeader, Table, linkBtnOutline, taka, when } from "@/components/admin/ui";
import { adminBtnOutline, adminInput } from "@/components/admin/admin-form";

export const metadata = { title: "Orders" };
const STATUSES = ["", "payment_submitted", "pending_payment", "paid", "cancelled", "refunded"];
const NAMES: Record<string, string> = { "": "All", payment_submitted: "Verify payment", pending_payment: "Awaiting payment", paid: "Paid", cancelled: "Cancelled", refunded: "Refunded" };

export default async function OrdersAdmin({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = one(sp.status), q = one(sp.q), page = Math.max(1, Number(one(sp.page)) || 1);
  const data = await adminOrders({ status, q, page });
  const qs = (p: number) => `?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Orders" subtitle={`${data.total} found`} actions={<DownloadLink href="/admin/orders/export" />} />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => (
          <Link key={s} href={s ? `?status=${s}` : "?"} className={`rounded-full border px-3 py-1 text-xs ${status === s ? "border-gold text-gold-soft" : "border-line text-muted hover:border-gold"}`}>{NAMES[s]}</Link>
        ))}
        <form className="ml-auto flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder="Order no., email, txn ID, number" className={`${adminInput} w-64`} />
          <button className={adminBtnOutline}>Search</button>
        </form>
      </div>
      <Table head={["Order", "Placed", "Customer", "Book", "Amount", "Txn ID", "Status"]} empty={data.items.length ? undefined : "No orders match."}>
        {data.items.map((o) => (
          <tr key={o.id}>
            <td className="px-4 py-3"><Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-xs text-gold hover:text-gold-soft">{o.orderNumber}</Link></td>
            <td className="px-4 py-3 text-muted">{when(o.createdAt)}</td>
            <td className="px-4 py-3">{o.customer?.email}</td>
            <td className="px-4 py-3">{o.bookTitle.en || o.bookTitle.bn}</td>
            <td className="px-4 py-3">{taka(o.amount)}</td>
            <td className="px-4 py-3 font-mono text-xs">{o.transactionId || "—"}</td>
            <td className="px-4 py-3"><Badge value={o.status} /></td>
          </tr>
        ))}
      </Table>
      {data.pages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={qs(page - 1)} className={linkBtnOutline}>← Newer</Link> : <span />}
          <span className="text-muted">Page {page} of {data.pages}</span>
          {page < data.pages ? <Link href={qs(page + 1)} className={linkBtnOutline}>Older →</Link> : <span />}
        </div>
      )}
    </>
  );
}
