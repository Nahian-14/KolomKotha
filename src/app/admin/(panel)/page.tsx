import Link from "next/link";
import { getDashboard } from "@/services/admin";
import { Badge, Card, PageHeader, Stat, Table, taka, when } from "@/components/admin/ui";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const d = await getDashboard();
  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick look at the shop." />
      {d.awaitingVerification > 0 && (
        <Link href="/admin/orders?status=payment_submitted" className="mb-6 block rounded-xl border border-[#7fa6d6]/50 bg-[#7fa6d6]/10 p-4 text-sm">
          {d.awaitingVerification} payment{d.awaitingVerification > 1 ? "s" : ""} waiting for you to verify →
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue (confirmed)" value={taka(d.revenue)} hint={`${d.paidOrders} paid orders`} href="/admin/orders?status=paid" />
        <Stat label="Orders" value={d.orders} hint={`${d.awaitingPayment} awaiting payment`} href="/admin/orders" />
        <Stat label="Books" value={d.books} hint={`${d.published} published`} href="/admin/books" />
        <Stat label="Customers" value={d.customers} hint={`${d.unread} new messages`} href="/admin/customers" />
      </div>
      <p className="mt-4 text-xs text-muted">
        Files stored in the database: {d.storage.files} ({(d.storage.bytes / 1024 / 1024).toFixed(1)} MB). The free MongoDB Atlas plan holds 512 MB in total (books, orders and files together).
      </p>

      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Recent orders">
          <Table head={["Order", "Customer", "Book", "Amount", "Status"]} empty={d.recent.length ? undefined : "No orders yet."}>
            {d.recent.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3"><Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-xs text-gold hover:text-gold-soft">{o.orderNumber}</Link></td>
                <td className="px-4 py-3">{o.customer?.email}</td>
                <td className="px-4 py-3">{o.bookTitle.en || o.bookTitle.bn}</td>
                <td className="px-4 py-3">{taka(o.amount)}</td>
                <td className="px-4 py-3"><Badge value={o.status} /></td>
              </tr>
            ))}
          </Table>
        </Card>
        <div className="space-y-6">
          <Card title="Popular books">
            {d.popular.length === 0 ? <p className="text-sm text-muted">Nothing yet.</p> : (
              <ol className="space-y-2 text-sm">
                {d.popular.map((b) => <li key={b.slug} className="flex justify-between gap-3"><span className="truncate">{b.title.en || b.title.bn}</span><span className="text-muted">{b.sales} sold</span></li>)}
              </ol>
            )}
          </Card>
          <Card title="Recent activity">
            {d.audit.length === 0 ? <p className="text-sm text-muted">No admin activity yet.</p> : (
              <ul className="space-y-3 text-xs">
                {d.audit.map((a) => <li key={a.id}><p>{a.action}{a.summary ? ` – ${a.summary}` : ""}</p><p className="text-muted">{when(a.when)}</p></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
