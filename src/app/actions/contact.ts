"use server";

import { defaultLocale, isLocale } from "@/config/site";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { contactSchema, fieldErrors } from "@/lib/validation/forms";
import { ContactMessage } from "@/models/contact-message";
import type { FormState } from "@/types/forms";
import { looksLikeBot } from "./spam";

export async function sendContactMessage(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const rawLang = String(formData.get("lang") ?? "");
  const locale = isLocale(rawLang) ? rawLang : defaultLocale;

  if (looksLikeBot(formData)) return { status: "success" };

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject") ?? "",
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return { status: "error", error: "invalid", fields: fieldErrors(parsed.error) };
  }
  if (dataMode() !== "database") return { status: "error", error: "unavailable" };

  try {
    const ipHash = hashIp(await getClientIp());
    if (!(await rateLimit(`contact:${ipHash}`, 3, 3600))) {
      return { status: "error", error: "rateLimited" };
    }
    await connectToDatabase();
    await ContactMessage.create({ ...parsed.data, locale, ipHash });
    // Admin email/WhatsApp alerts for new messages are added in Phase 7.
    return { status: "success" };
  } catch (error) {
    console.error("[contact] failed", error);
    return { status: "error", error: "serverError" };
  }
}
