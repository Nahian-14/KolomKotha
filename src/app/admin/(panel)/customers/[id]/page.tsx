import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCustomer } from "@/services/admin";
import { Badge, Card, PageHeader, Table, taka, when } from "@/components/admin/ui";
import { ConfirmButton, adminBtn, adminInput } from "@/components/admin/admin-form";
import { grantAccessAction, revokeAccessAction, setCustomerStatusAction } from "@/app/admin/actions/people";

export default async function CustomerAdmin({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  const data = await adminCustomer(id);
  if (!data) notFound();
  const { user, orders, owned, grantable } = data;
  return (
    <>
      <Link href="/admin/customers" className="text-sm text-muted hover:text-gold">← Customers</Link>
      <PageHeader title={user.name || user.email} actions={<Badge value={user.status} />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Account">
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-sm">
            <dt className="text-muted">Email</dt><dd>{user.email}</dd>
            <dt className="text-muted">Phone</dt><dd>{user.phone || "—"}</dd>
            <dt className="text-muted">Joined</dt><dd>{when(user.joined)}</dd>
            <dt className="text-muted">Last sign-in</dt><dd>{when(user.lastLogin)}</dd>
          </dl>
          {user.role === "customer" && (
            <div className="mt-5">
              {user.status === "active"
                ? <ConfirmButton action={setCustomerStatusAction} fields={{ id: user.id, status: "suspended" }} label="Suspend account" confirm="Suspend this customer? They will be signed out of everything and cannot sign in." danger />
                : <ConfirmButton action={setCustomerStatusAction} fields={{ id: user.id, status: "active" }} label="Restore account" />}
            </div>
          )}
        </Card>
        <Card title="Books they can read">
          {owned.length === 0 ? <p className="text-sm text-muted">None yet.</p> : (
            <ul className="space-y-2 text-sm">
              {owned.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3"><span>{b.title.en || b.title.bn}</span>
                  <ConfirmButton action={revokeAccessAction} fields={{ userId: user.id, bookId: b.id }} label="Remove" confirm="Remove this reader’s access to the book?" danger /></li>
              ))}
            </ul>
          )}
          {grantable.length > 0 && (
            <form action={grantAccessAction} className="mt-5 flex gap-2 border-t border-line pt-4">
              <input type="hidden" name="userId" value={user.id} />
              <select name="bookId" className={adminInput} aria-label="Book to give">{grantable.map((b) => <option key={b.id} value={b.id}>{b.title.en || b.title.bn}</option>)}</select>
              <button className={adminBtn}>Give access</button>
            </form>
          )}
        </Card>
      </div>
      <h2 className="mb-3 mt-8 text-lg">Orders</h2>
      <Table head={["Order", "Placed", "Book", "Amount", "Status"]} empty={orders.length ? undefined : "No orders."}>
        {orders.map((o) => (
          <tr key={o.id}>
            <td className="px-4 py-3"><Link href={`/admin/orders/${o.orderNumber}`} className="font-mono text-xs text-gold">{o.orderNumber}</Link></td>
            <td className="px-4 py-3 text-muted">{when(o.createdAt)}</td>
            <td className="px-4 py-3">{o.bookTitle.en || o.bookTitle.bn}</td>
            <td className="px-4 py-3">{taka(o.amount)}</td>
            <td className="px-4 py-3"><Badge value={o.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
