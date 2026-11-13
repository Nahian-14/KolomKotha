import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { AccountNav } from "@/components/account/account-nav";
import { LogoutButton } from "@/components/auth/logout-button";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccountLayout({ children, params }: LayoutProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  const dict = getDictionary(lang);
  const a = dict.account;

  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[220px_1fr] lg:gap-12 lg:py-14">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-4 hidden truncate text-sm text-muted lg:block">{user.email}</p>
        <AccountNav
          items={[
            { href: `/${lang}/account`, label: a.dashboard, exact: true },
            { href: `/${lang}/library`, label: dict.nav.library },
            { href: `/${lang}/account/orders`, label: a.orders },
            { href: `/${lang}/account/wishlist`, label: a.wishlist },
            { href: `/${lang}/account/settings`, label: a.settings },
          ]}
        />
        <div className="mt-4 hidden lg:block">
          <LogoutButton label={dict.auth.signOut} redirectTo={`/${lang}`} />
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
