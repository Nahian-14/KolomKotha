import { notFound } from "next/navigation";

/**
 * Catch-all so that unknown URLs under /bn or /en render the localized
 * not-found page inside the normal layout (navbar + footer).
 * Pages built in later phases take priority over this route automatically.
 */
export default function CatchAll() {
  notFound();
}
