import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOrigin } from "@/lib/auth/origin";
import { createSession, SESSION_COOKIE, SessionError, sessionCookieOptions } from "@/lib/auth/session";
import { dataMode } from "@/lib/db/mode";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ idToken: z.string().min(20).max(8192) });

/** POST /api/auth/session  { idToken } -> sets the httpOnly session cookie. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  if (dataMode() !== "database") return NextResponse.json({ error: "unavailable" }, { status: 503 });

  try {
    if (!(await rateLimit(`session:${hashIp(await getClientIp())}`, 20, 600))) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    const { cookie, user } = await createSession(parsed.data.idToken);
    const response = NextResponse.json({ ok: true, role: user.role });
    response.cookies.set(SESSION_COOKIE, cookie, sessionCookieOptions);
    return response;
  } catch (error) {
    if (error instanceof SessionError) {
      const status = error.code === "suspended" ? 403 : error.code === "unavailable" ? 503 : 401;
      return NextResponse.json({ error: error.code }, { status });
    }
    console.error("[auth] session creation failed", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
