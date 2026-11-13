import "server-only";

/**
 * Cheap, invisible spam checks shared by the public forms:
 *  - `company` is a honeypot field hidden from people; bots fill it in.
 *  - `ts` is when the form appeared in the browser (added by useStampedAction);
 *    a human takes longer than 2.5 s, and a bot posting straight to the endpoint sends none.
 * Failing bots are told "success" so they don't learn what tripped them.
 */
export function looksLikeBot(formData: FormData): boolean {
  if (String(formData.get("company") ?? "").trim() !== "") return true;
  const shownAt = Number(formData.get("ts"));
  if (!Number.isFinite(shownAt) || shownAt <= 0) return true;
  return Date.now() - shownAt < 2500;
}
