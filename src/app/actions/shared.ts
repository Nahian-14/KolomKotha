import "server-only";
import { defaultLocale, isLocale, type Locale } from "@/config/site";
import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export function parseLang(value: FormDataEntryValue | null): Locale {
  const v = String(value ?? "");
  return isLocale(v) ? v : defaultLocale;
}

/** Signed-in user or redirect to login (and back to `nextPath` afterwards). */
export async function userOrLogin(lang: Locale, nextPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}
