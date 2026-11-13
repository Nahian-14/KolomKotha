import Link from "next/link";
import { BookOpenText, Library, Search, User } from "lucide-react";
import { siteConfig, type Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/lib/auth/session";
import { Container } from "@/components/ui/container";
import { LogoutButton } from "@/components/auth/logout-button";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";

export async function Navbar({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.nav;
  const user = await getCurrentUser();
  const items = [
    { href: `/${lang}`, label: t.home },
    { href: `/${lang}/books`, label: t.books },
    { href: `/${lang}/author`, label: t.author },
    { href: `/${lang}/categories`, label: t.categories },
    { href: `/${lang}/journal`, label: t.journal },
    { href: `/${lang}/contact`, label: t.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/90 backdrop-blur">
      <Container className="relative flex h-16 items-center justify-between gap-4 lg:h-[72px]">
        <Link
          href={`/${lang}`}
          className="flex items-center gap-2.5 text-ivory"
          aria-label={siteConfig.name[lang]}
        >
          <BookOpenText className="text-gold" size={26} strokeWidth={1.6} />
          <span className="font-heading text-xl font-semibold tracking-tight">
            {siteConfig.name[lang]}
          </span>
        </Link>

        <nav aria-label={t.mainNavigation} className="hidden lg:block">
          <ul className="flex items-center gap-8 text-sm">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-muted transition-colors hover:text-ivory"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href={`/${lang}/books`}
              aria-label={t.search}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ivory"
            >
              <Search size={19} />
            </Link>
            {user && (
              <Link
                href={`/${lang}/library`}
                aria-label={t.library}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ivory"
              >
                <Library size={19} />
              </Link>
            )}
            <Link
              href={user ? `/${lang}/account` : `/${lang}/login`}
              aria-label={user ? t.account : t.signIn}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ivory"
            >
              <User size={19} />
            </Link>
          </div>

          <LanguageSwitcher current={lang} label={t.language} />

          <MobileMenu
            items={items}
            openLabel={t.openMenu}
            closeLabel={t.closeMenu}
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
              {user ? (
                <>
                  <Link href={`/${lang}/library`} className="inline-flex items-center gap-2 text-muted hover:text-ivory">
                    <Library size={18} /> {t.library}
                  </Link>
                  <Link href={`/${lang}/account`} className="inline-flex items-center gap-2 text-muted hover:text-ivory">
                    <User size={18} /> {t.account}
                  </Link>
                  <LogoutButton label={dict.auth.signOut} redirectTo={`/${lang}`} />
                </>
              ) : (
                <Link href={`/${lang}/login`} className="inline-flex items-center gap-2 text-muted hover:text-ivory">
                  <User size={18} /> {t.signIn}
                </Link>
              )}
            </div>
          </MobileMenu>
        </div>
      </Container>
    </header>
  );
}
