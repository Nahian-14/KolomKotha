import "server-only";

/**
 * CSRF defence for JSON route handlers: browsers always send an Origin header
 * on cross-site POSTs, and it must match this site's host. (Server Actions
 * already get this check from Next.js.)
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
