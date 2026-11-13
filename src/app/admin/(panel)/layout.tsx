import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { dbReady } from "@/services/commerce";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Order } from "@/models/order";
import { ContactMessage } from "@/models/contact-message";
import { Review } from "@/models/engagement";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const ready = dbReady();
  let badges = { orders: 0, messages: 0, reviews: 0 };
  if (ready) {
    try {
      await connectToDatabase();
      const [orders, messages, reviews] = await Promise.all([
        Order.countDocuments({ status: "payment_submitted" }),
        ContactMessage.countDocuments({ status: "new" }),
        Review.countDocuments({ status: "pending" }),
      ]);
      badges = { orders, messages, reviews };
    } catch (e) {
      console.error("[admin] badge query failed", e);
    }
  }
  const items = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/orders", label: "Orders", badge: badges.orders },
    { href: "/admin/books", label: "Books" },
    { href: "/admin/categories", label: "Categories" },
    { href: "/admin/articles", label: "Journal" },
    { href: "/admin/author", label: "Author profile" },
    { href: "/admin/customers", label: "Customers" },
    { href: "/admin/reviews", label: "Reviews", badge: badges.reviews },
    { href: "/admin/messages", label: "Messages", badge: badges.messages },
    { href: "/admin/subscribers", label: "Subscribers" },
    { href: "/admin/settings", label: "Settings" },
    { href: "/admin/audit", label: "Activity log" },
  ];
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_1fr] lg:gap-10 lg:py-10">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <p className="font-heading text-xl text-gold-soft">Kolomkotha admin</p>
        <p className="mb-4 truncate text-xs text-muted">{admin.email}</p>
        <AdminNav items={items} />
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          <Link href="/" className="text-muted hover:text-gold">View site ↗</Link>
          <LogoutButton label="Sign out" redirectTo="/admin/login" />
        </div>
      </aside>
      <main className="min-w-0">
        {ready ? children : (
          <div className="rounded-xl border border-line bg-surface p-6">
            <h1 className="text-xl">Database not connected</h1>
            <p className="mt-2 text-sm text-muted">Set MONGODB_URI in your environment (see docs/SETUP.md). The admin tools need the database.</p>
          </div>
        )}
      </main>
    </div>
  );
}
