import { NextResponse, type NextRequest } from "next/server";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/config/site";

const ONE_YEAR = 60 * 60 * 24 * 365;

function setLocaleCookie(response: NextResponse, locale: Locale) {
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR,
    sameSite: "lax",
  });
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const segment = pathname.split("/")[1] ?? "";

  // Already has a locale prefix: remember it so the choice persists.
  if (isLocale(segment)) {
    return setLocaleCookie(NextResponse.next(), segment);
  }

  // No locale prefix: use the saved choice, otherwise Bengali (the default).
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale: Locale = saved && isLocale(saved) ? saved : defaultLocale;

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return setLocaleCookie(NextResponse.redirect(url), locale);
}

export const config = {
  // Skip Next internals, API routes and anything with a file extension.
  matcher: ["/((?!_next|api|admin|.*\\..*).*)"],
};
