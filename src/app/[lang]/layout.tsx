import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";

// Self-hosted fonts (no network needed at build time).
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/noto-serif-bengali";
import "@fontsource/noto-sans-bengali/400.css";
import "@fontsource/noto-sans-bengali/500.css";
import "@fontsource/noto-sans-bengali/700.css";
import "../globals.css";

import { isLocale, locales, siteConfig } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

// Pages read live content (books, author profile, ...) from MongoDB, so they
// are rendered per request: admin edits show immediately and `next build`
// never needs database access.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = getDictionary(lang);

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: `${siteConfig.name[lang]} | ${dict.meta.title}`,
      template: `%s | ${siteConfig.name[lang]}`,
    },
    description: dict.meta.description,
    // Canonical + hreflang alternates are set per page (Phase 2), because a
    // layout-level value would wrongly point every page at the homepage.
    openGraph: {
      type: "website",
      siteName: siteConfig.name[lang],
      locale: lang === "bn" ? "bn_BD" : "en_US",
      title: siteConfig.name[lang],
      description: dict.meta.description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#171719",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  return (
    <html lang={lang}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:text-bg"
        >
          {lang === "bn" ? "মূল অংশে যান" : "Skip to content"}
        </a>
        <Navbar lang={lang} dict={dict} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer lang={lang} dict={dict} />
      </body>
    </html>
  );
}
