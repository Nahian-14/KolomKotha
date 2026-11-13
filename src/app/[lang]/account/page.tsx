import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { countMyPurchases, dbReady, getRecentlyRead, listMyOrders } from "@/services/commerce";
import { t } from "@/types/content";
import { OrderStatusBadge } from "@/components/account/order-status";
import { CoverImage } from "@/components/books/cover-image";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeading } from "@/components/common/section-heading";

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const dict = getDictionary(lang);
  const a = dict.account;

  const [owned, recent, orders] = await Promise.all([
    countMyPurchases(user.id),
    getRecentlyRead(user.id, 3),
    listMyOrders(user.id),
  ]);

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl">{a.welcome.replace("{name}", user.name)}</h1>
        {!dbReady() && <p className="mt-3 text-sm text-muted">{a.dbMissing}</p>}
        {user.role === "admin" && (
          <Link href="/admin" className="mt-3 inline-block text-sm text-gold hover:text-gold-soft">{a.adminLink} →</Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[var(--radius)] border border-line bg-surface p-6">
          <p className="text-sm text-muted">{a.purchased}</p>
          <p className="mt-1 font-heading text-4xl text-gold-soft">{formatNumber(owned, lang)}</p>
        </div>
        <div className="rounded-[var(--radius)] border border-line bg-surface p-6">
          <p className="text-sm text-muted">{a.orders}</p>
          <p className="mt-1 font-heading text-4xl text-gold-soft">{formatNumber(orders.length, lang)}</p>
        </div>
      </div>

      <section>
        <SectionHeading title={a.recentlyRead} />
        {recent.length === 0 ? (
          <EmptyState title={a.noneRead} />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-3">
            {recent.map((item) => (
              <li key={item.book.id}>
                <Link href={`/${lang}/read/${item.book.slug}`} className="group block">
                  <CoverImage src={item.book.coverFront} title={t(item.book.title, lang)} />
                  <p className="mt-3 line-clamp-1 font-heading group-hover:text-gold">{t(item.book.title, lang)}</p>
                  <p className="text-xs text-muted">{dict.library.progress.replace("{percent}", formatNumber(item.progress, lang))}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionHeading title={a.recentOrders} action={{ href: `/${lang}/account/orders`, label: a.viewAll }} />
        {orders.length === 0 ? (
          <EmptyState title={a.noOrders} />
        ) : (
          <ul className="divide-y divide-line rounded-[var(--radius)] border border-line">
            {orders.slice(0, 4).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/${lang}/account/orders/${o.orderNumber}`} className="font-heading hover:text-gold">{t(o.bookTitle, lang)}</Link>
                  <p className="text-xs text-muted">{o.orderNumber} · {formatDate(o.createdAt, lang)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm">{formatCurrency(o.amount, lang)}</span>
                  <OrderStatusBadge status={o.status} dict={dict} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
