"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { fieldErrors } from "@/lib/validation/forms";
import { paymentSchema } from "@/lib/validation/commerce";
import { cancelMyOrder, createOrder, submitPayment, type CreateOrderResult } from "@/services/commerce";
import type { FormState } from "@/types/forms";
import { parseLang, userOrLogin } from "./shared";

/** "Order this book": creates (or reopens) the reader's order, then shows the payment page. */
export async function requestBook(formData: FormData): Promise<void> {
  const lang = parseLang(formData.get("lang"));
  const slug = String(formData.get("slug") ?? "").slice(0, 120);
  const bookPath = `/${lang}/books/${encodeURIComponent(slug)}`;
  const user = await userOrLogin(lang, bookPath);

  let result: CreateOrderResult;
  try {
    result = (await rateLimit(`order:${user.id}`, 20, 3600))
      ? await createOrder(user.id, slug)
      : { ok: false, reason: "server" };
  } catch (error) {
    console.error("[orders] request failed", error);
    result = { ok: false, reason: "server" };
  }

  // redirect() works by throwing, so it must stay outside the try/catch above.
  if (!result.ok) redirect(`${bookPath}?orderError=${result.reason}`);
  if (result.kind === "free") redirect(`/${lang}/library`);
  redirect(`/${lang}/account/orders/${result.orderNumber}`);
}

export async function submitPaymentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const lang = parseLang(formData.get("lang"));
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const user = await userOrLogin(lang, `/${lang}/account/orders/${orderNumber}`);

  const parsed = paymentSchema.safeParse({
    orderNumber,
    method: formData.get("method"),
    transactionId: formData.get("transactionId"),
    payerNumber: formData.get("payerNumber"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { status: "error", error: "invalid", fields: fieldErrors(parsed.error) };

  try {
    if (!(await rateLimit(`payment:${user.id}`, 15, 3600))) return { status: "error", error: "rateLimited" };
    const ok = await submitPayment(user.id, parsed.data.orderNumber, {
      method: parsed.data.method,
      transactionId: parsed.data.transactionId,
      payerNumber: parsed.data.payerNumber,
      note: parsed.data.note,
    });
    if (!ok) return { status: "error", error: "unavailable" };
  } catch (error) {
    console.error("[orders] payment submit failed", error);
    return { status: "error", error: "serverError" };
  }
  revalidatePath(`/${lang}/account/orders/${orderNumber}`);
  return { status: "success" };
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const lang = parseLang(formData.get("lang"));
  const orderNumber = String(formData.get("orderNumber") ?? "");
  const user = await userOrLogin(lang, `/${lang}/account/orders/${orderNumber}`);
  if (/^KK-[A-Z0-9]{6}$/.test(orderNumber)) await cancelMyOrder(user.id, orderNumber);
  revalidatePath(`/${lang}/account/orders/${orderNumber}`);
  redirect(`/${lang}/account/orders/${orderNumber}`);
}
