import Link from "next/link";
import { notFound } from "next/navigation";
import { adminOrder } from "@/services/admin";
import { Badge, Card, PageHeader, taka, when } from "@/components/admin/ui";
import { ConfirmSubmit, adminBtn, adminInput } from "@/components/admin/admin-form";
import { cancelOrderAdminAction, markPaidAction, refundOrderAction } from "@/app/admin/actions/orders";

const ERRORS: Record<string, string> = {
  invalid_state: "That order is no longer in a state where this action applies (it may already have been handled).",
  not_found: "Order not found.",
  server: "Something went wrong. Check the server log and try again.",
};

export default async function OrderAdmin({ params, searchParams }: PageProps<"/admin/orders/[orderNumber]">) {
  const { orderNumber } = await params;
  const order = await adminOrder(orderNumber);
  if (!order) notFound();
  const err = (await searchParams).error;
  const open = order.status === "pending_payment" || order.status === "payment_submitted";
  const rows: [string, React.ReactNode][] = [
    ["Customer", order.customer ? <Link key="c" href={`/admin/customers/${order.customer.id}`} className="text-gold hover:text-gold-soft">{order.customer.name || order.customer.email} ({order.customer.email})</Link> : "—"],
    ["Book", order.bookTitle.en || order.bookTitle.bn],
    ["Amount", taka(order.amount)],
    ["Placed", when(order.createdAt)],
    ["Payment method", order.paymentMethod || "—"],
    ["Transaction ID", <span key="t" className="font-mono">{order.transactionId || "—"}</span>],
    ["Sender number", order.payerNumber || "—"],
    ["Submitted", when(order.paymentSubmittedAt)],
    ["Customer note", order.customerNote || "—"],
    ["Paid at", when(order.paidAt)],
  ];
  return (
    <>
      <Link href="/admin/orders" className="text-sm text-muted hover:text-gold">← Orders</Link>
      <PageHeader title={`Order ${order.orderNumber}`} actions={<Badge value={order.status} />} />
      {typeof err === "string" && <p role="alert" className="mb-4 rounded-lg border border-[#e58b7b]/50 p-3 text-sm text-[#e58b7b]">{ERRORS[err] ?? ERRORS.server}</p>}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Details">
          <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-sm">
            {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </Card>
        <Card title="Actions">
          {order.status === "payment_submitted" && <p className="mb-3 text-sm text-muted">Check the transaction ID in your bKash/Nagad/bank account first, then confirm.</p>}
          {order.adminNote && <p className="mb-3 text-sm text-muted">Last note: {order.adminNote}</p>}
          <form className="space-y-3">
            <input type="hidden" name="orderNumber" value={order.orderNumber} />
            <textarea name="note" rows={2} maxLength={500} placeholder="Internal note (optional)" className={adminInput} />
            <div className="flex flex-wrap gap-2">
              {open && <button type="submit" formAction={markPaidAction} className={adminBtn}>Confirm payment &amp; unlock book</button>}
              {open && <ConfirmSubmit label="Cancel order" confirm="Cancel this order?" formAction={cancelOrderAdminAction} danger />}
              {order.status === "paid" && <ConfirmSubmit label="Refund & revoke access" confirm="Mark as refunded and remove the reader's access to this book? (Refund the money yourself.)" formAction={refundOrderAction} danger />}
              {!open && order.status !== "paid" && <p className="text-sm text-muted">No further actions.</p>}
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
