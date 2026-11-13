import Link from "next/link";
import { siteConfig, type Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";

export function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const year = new Date().getFullYear();
  const links = [
    { href: `/${lang}/books`, label: dict.nav.books },
    { href: `/${lang}/author`, label: dict.nav.author },
    { href: `/${lang}/journal`, label: dict.nav.journal },
    { href: `/${lang}/contact`, label: dict.nav.contact },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-surface/40">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="font-heading text-2xl text-ivory">
            {siteConfig.name[lang]}
          </p>
          <OrnamentDivider className="my-4" />
          <p className="max-w-sm text-sm text-muted">{dict.footer.tagline}</p>
        </div>

        <nav aria-label={dict.footer.explore}>
          <p className="mb-4 text-xs uppercase tracking-widest text-gold">
            {dict.footer.explore}
          </p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="text-muted transition-colors hover:text-ivory"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      <div className="border-t border-line/70 py-5 text-center text-xs text-muted">
        © {formatNumber(year, lang).replace(/,/g, "")} {siteConfig.name[lang]}.{" "}
        {dict.footer.rights}
      </div>
    </footer>
  );
}
