"use server";

import { isLocale, defaultLocale } from "@/config/site";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { fieldErrors, newsletterSchema } from "@/lib/validation/forms";
import { Subscriber } from "@/models/subscriber";
import type { FormState } from "@/types/forms";
import { looksLikeBot } from "./spam";

export async function subscribeToNewsletter(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const rawLang = String(formData.get("lang") ?? "");
  const locale = isLocale(rawLang) ? rawLang : defaultLocale;

  if (looksLikeBot(formData)) return { status: "success" };

  const parsed = newsletterSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { status: "error", error: "invalid", fields: fieldErrors(parsed.error) };
  }
  if (dataMode() !== "database") return { status: "error", error: "unavailable" };

  try {
    const ip = hashIp(await getClientIp());
    if (!(await rateLimit(`newsletter:${ip}`, 5, 3600))) {
      return { status: "error", error: "rateLimited" };
    }
    await connectToDatabase();
    // Upsert: subscribing twice is not an error, and doesn't reveal who is already subscribed.
    await Subscriber.updateOne(
      { email: parsed.data.email },
      { $setOnInsert: { email: parsed.data.email, locale, status: "active" } },
      { upsert: true },
    );
    return { status: "success" };
  } catch (error) {
    console.error("[newsletter] failed", error);
    return { status: "error", error: "serverError" };
  }
}
