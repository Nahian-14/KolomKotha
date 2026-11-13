/**
 * Only allow http(s) and mailto links that come from the database, so an
 * entry like "javascript:..." can never become a clickable link.
 */
export function safeUrl(value: string | null | undefined): string {
  if (!value) return "";
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : "";
  } catch {
    return "";
  }
}
