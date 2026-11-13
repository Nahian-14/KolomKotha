import "server-only";
import { devFakeUser } from "./dev-user";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { DecodedIdToken } from "firebase-admin/auth";
import { defaultLocale, type Locale } from "@/config/site";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { adminAuth } from "@/lib/firebase/admin";
import { User } from "@/models/user";
import type { SessionUser } from "./types";

export const SESSION_COOKIE = "kk_session";
export const SESSION_DAYS = 5;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MS / 1000,
};

const adminEmail = () => process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase() || "";

export class SessionError extends Error {
  constructor(
    public code: "invalid_token" | "email_not_verified" | "suspended" | "recent_login_required" | "unavailable",
  ) {
    super(code);
  }
}

/**
 * Turns a freshly issued Firebase ID token into a server session cookie.
 *  - Verifies the token with Google's public keys (cannot be forged).
 *  - Requires a verified email, so every signed-in account owns its address.
 *  - Creates/updates the user profile in MongoDB.
 *  - Promotes the one configured admin email to admin (only when verified).
 */
export async function createSession(idToken: string): Promise<{ cookie: string; user: SessionUser }> {
  if (dataMode() !== "database") throw new SessionError("unavailable");

  let decoded: DecodedIdToken;
  try {
    decoded = await adminAuth().verifyIdToken(idToken, true);
  } catch {
    throw new SessionError("invalid_token");
  }
  // Only accept tokens from a sign-in in the last 5 minutes.
  if (Date.now() / 1000 - decoded.auth_time > 5 * 60) throw new SessionError("recent_login_required");
  if (!decoded.email || !decoded.email_verified) throw new SessionError("email_not_verified");

  await connectToDatabase();
  const email = decoded.email.toLowerCase();
  const shouldBeAdmin = adminEmail() !== "" && email === adminEmail();

  const existing = await User.findOne({ firebaseUid: decoded.uid });
  if (existing?.status === "suspended") throw new SessionError("suspended");

  const user = await User.findOneAndUpdate(
    { firebaseUid: decoded.uid },
    {
      $set: {
        email,
        emailVerified: true,
        lastLoginAt: new Date(),
        ...(shouldBeAdmin ? { role: "admin" } : {}),
      },
      $setOnInsert: {
        firebaseUid: decoded.uid,
        name: (decoded.name as string | undefined) ?? "",
        locale: defaultLocale,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  const cookie = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_MS });
  return { cookie, user: toSessionUser(user) };
}

function toSessionUser(u: {
  _id: unknown;
  firebaseUid: string;
  email: string;
  name?: string | null;
  role: "customer" | "admin";
  locale?: string | null;
  emailVerified?: boolean | null;
}): SessionUser {
  return {
    id: String(u._id),
    uid: u.firebaseUid,
    email: u.email,
    name: u.name || u.email.split("@")[0],
    role: u.role,
    locale: u.locale === "en" ? "en" : "bn",
    emailVerified: Boolean(u.emailVerified),
  };
}


/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const fake = devFakeUser();
  if (fake) return fake;
  if (dataMode() !== "database") return null;

  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!cookie) return null;

  try {
    // checkRevoked=false keeps this fast; suspension is enforced by the DB check below.
    const decoded = await adminAuth().verifySessionCookie(cookie, false);
    await connectToDatabase();
    const user = await User.findOne({ firebaseUid: decoded.uid }).lean();
    if (!user || user.status !== "active") return null;
    return toSessionUser(user);
  } catch {
    return null;
  }
});

/** For customer pages: send anonymous visitors to the login page, then back. */
export async function requireUser(lang: Locale, nextPath: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** For /admin pages. Visitors → admin login; signed-in non-admins see a 404. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "admin") notFound();
  return user;
}

/** For server actions / handlers: throws instead of redirecting. */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("Forbidden");
  return user;
}
