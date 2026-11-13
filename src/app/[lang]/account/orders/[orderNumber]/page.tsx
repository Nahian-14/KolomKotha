import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDate } from "@/lib/format";
import { getSiteSettings } from "@/services/author";
import { getMyOrder } from "@/services/commerce";
import { t } from "@/types/content";
import { cancelOrderAction } from "@/app/actions/orders";
import { OrderStatusBadge } from "@/components/account/order-status";
import { PaymentForm } from "@/components/account/payment-form";
import { Paragraphs } from "@/components/common/paragraphs";
import { Button, ButtonLink } from "@/components/ui/button";

export default async function OrderPage({ params }: PageProps<"/[lang]/account/orders/[orderNumber]">) {
  const { lang, orderNumber } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account/orders/${orderNumber}`);
  const dict = getDictionary(lang);
  const o = dict.orders;

  const [order, settings] = await Promise.all([getMyOrder(user.id, orderNumber), getSiteSettings()]);
  if (!order) notFound();

  const open = order.status === "pending_payment" || order.status === "payment_submitted";
  const pay = settings.payment;
  const instructions = t(pay.instructions, lang);
  const numbers = [
    [o.methods.bkash, pay.bkashNumber],
    [o.methods.nagad, pay.nagadNumber],
  ].filter(([, v]) => v);
  const hasAnyInstruction = numbers.length > 0 || pay.bankDetails || instructions;

  return (
    <div className="max-w-2xl">
      <Link href={`/${lang}/account/orders`} className="text-sm text-muted hover:text-gold">← {o.back}</Link>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <h1 className="text-3xl">{o.detailTitle.replace("{number}", order.orderNumber)}</h1>
        <OrderStatusBadge status={order.status} dict={dict} />
      </div>

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 rounded-[var(--radius)] border border-line bg-surface p-5 text-sm">
        <dt className="text-muted">{o.book}</dt>
        <dd><Link href={`/${lang}/books/${order.bookSlug}`} className="hover:text-gold">{t(order.bookTitle, lang)}</Link></dd>
        <dt className="text-muted">{o.amount}</dt>
        <dd className="text-gold-soft">{formatCurrency(order.amount, lang)}</dd>
        <dt className="text-muted">{o.date}</dt>
        <dd>{formatDate(order.createdAt, lang)}</dd>
        {order.transactionId && (<><dt className="text-muted">{o.trxId}</dt><dd className="font-mono text-xs">{order.transactionId}</dd></>)}
      </dl>

      {order.status === "paid" && (
        <div className="mt-8 space-y-4">
          <p className="text-gold-soft">{o.paidMsg}</p>
          <ButtonLink href={`/${lang}/library`}>{o.goLibrary}</ButtonLink>
        </div>
      )}
      {order.status === "cancelled" && <p className="mt-8 text-muted">{o.cancelledMsg}</p>}
      {order.status === "refunded" && <p className="mt-8 text-muted">{o.refundedMsg}</p>}

      {open && (
        <>
          <section className="mt-10">
            <h2 className="text-xl">{o.howToPay}</h2>
            {hasAnyInstruction ? (
              <div className="mt-4 space-y-4 text-sm">
                <Paragraphs text={instructions || o.defaultInstructions} className="text-muted" />
                {numbers.length > 0 && (
                  <ul className="space-y-1">
                    {numbers.map(([label, num]) => (
                      <li key={label}>{label}: <span dir="ltr" className="font-mono text-gold-soft">{num}</span></li>
                    ))}
                  </ul>
                )}
                {pay.bankDetails && (
                  <div>
                    <p className="text-muted">{o.bankDetails}</p>
                    <p className="whitespace-pre-line">{pay.bankDetails}</p>
                  </div>
                )}
                <p className="text-muted">{o.reference} <span className="font-mono text-ivory">{order.orderNumber}</span></p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">{o.noInstructions}</p>
            )}
          </section>

          <section className="mt-10">
            <h2 className="text-xl">{o.formTitle}</h2>
            {order.status === "payment_submitted" && (
              <p className="mt-2 text-sm text-gold-soft">{o.awaiting} {o.resubmit}</p>
            )}
            <div className="mt-5">
              <PaymentForm
                lang={lang}
                orderNumber={order.orderNumber}
                labels={{ method: o.method, methods: o.methods, trxId: o.trxId, payerNumber: o.payerNumber, note: o.note, submit: o.submit, submitting: o.submitting, submitted: o.submitted }}
                messages={dict.forms}
                defaults={{ method: order.paymentMethod, transactionId: order.transactionId, payerNumber: order.payerNumber, note: order.customerNote }}
              />
            </div>
          </section>

          <form action={cancelOrderAction} className="mt-10 border-t border-line pt-6">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="orderNumber" value={order.orderNumber} />
            <Button type="submit" variant="ghost" size="sm">{o.cancel}</Button>
          </form>
        </>
      )}
    </div>
  );
}
