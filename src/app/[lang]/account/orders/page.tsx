import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDate } from "@/lib/format";
import { listMyOrders } from "@/services/commerce";
import { t } from "@/types/content";
import { OrderStatusBadge } from "@/components/account/order-status";
import { EmptyState } from "@/components/common/empty-state";

export default async function OrdersPage({ params }: PageProps<"/[lang]/account/orders">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account/orders`);
  const dict = getDictionary(lang);
  const o = dict.orders;
  const orders = await listMyOrders(user.id);

  return (
    <div>
      <h1 className="mb-8 text-3xl">{o.title}</h1>
      {orders.length === 0 ? (
        <EmptyState title={o.none} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius)] border border-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface text-left text-muted">
              <tr>
                {[o.number, o.date, o.book, o.amount, o.status, ""].map((h, i) => (
                  <th key={i} className="px-4 py-3 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((ord) => (
                <tr key={ord.id}>
                  <td className="px-4 py-3 font-mono text-xs">{ord.orderNumber}</td>
                  <td className="px-4 py-3">{formatDate(ord.createdAt, lang)}</td>
                  <td className="px-4 py-3">{t(ord.bookTitle, lang)}</td>
                  <td className="px-4 py-3">{formatCurrency(ord.amount, lang)}</td>
                  <td className="px-4 py-3"><OrderStatusBadge status={ord.status} dict={dict} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/${lang}/account/orders/${ord.orderNumber}`} className="text-gold hover:text-gold-soft">{o.view}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
