import Link from "next/link";
import { cookies } from "next/headers";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  // not-found pages don't receive route params, so read the saved language.
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const lang = saved && isLocale(saved) ? saved : defaultLocale;
  const t = getDictionary(lang).errors;

  return (
    <Container className="max-w-2xl py-28 text-center">
      <p className="font-heading text-6xl text-gold">404</p>
      <OrnamentDivider align="center" className="my-6" />
      <h1 className="text-2xl">{t.notFoundTitle}</h1>
      <p className="mt-3 text-muted">{t.notFoundBody}</p>
      <Link href={`/${lang}`} className={`${buttonVariants()} mt-8`}>
        {t.backHome}
      </Link>
    </Container>
  );
}
