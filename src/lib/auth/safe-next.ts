/**
 * Accepts only same-site relative paths for "go back after login", so a
 * crafted link can't redirect people to another website (open redirect).
 */
export function safeNext(next: string | null | undefined, fallback: string): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\") || /[\r\n]/.test(next)) {
    return fallback;
  }
  return next;
}
