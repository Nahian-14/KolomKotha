"use server";

import { revalidatePath } from "next/cache";
import { rateLimit } from "@/lib/rate-limit";
import { fieldErrors } from "@/lib/validation/forms";
import { reviewSchema } from "@/lib/validation/commerce";
import { getBookBySlug } from "@/services/books";
import { submitReview, toggleWishlist } from "@/services/engagement";
import type { FormState } from "@/types/forms";
import { parseLang, userOrLogin } from "./shared";

export async function toggleWishlistAction(formData: FormData): Promise<void> {
  const lang = parseLang(formData.get("lang"));
  const slug = String(formData.get("slug") ?? "").slice(0, 120);
  const user = await userOrLogin(lang, `/${lang}/books/${encodeURIComponent(slug)}`);
  const book = await getBookBySlug(slug);
  if (book) {
    try {
      await toggleWishlist(user.id, book.id);
    } catch (error) {
      console.error("[wishlist] toggle failed", error);
    }
  }
  revalidatePath(`/${lang}/books/${slug}`);
  revalidatePath(`/${lang}/account/wishlist`);
}

export async function submitReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const lang = parseLang(formData.get("lang"));
  const slug = String(formData.get("slug") ?? "");
  const user = await userOrLogin(lang, `/${lang}/books/${encodeURIComponent(slug)}`);

  const parsed = reviewSchema.safeParse({ slug, rating: formData.get("rating"), text: formData.get("text") ?? "" });
  if (!parsed.success) return { status: "error", error: "invalid", fields: fieldErrors(parsed.error) };

  try {
    if (!(await rateLimit(`review:${user.id}`, 10, 3600))) return { status: "error", error: "rateLimited" };
    const book = await getBookBySlug(parsed.data.slug);
    if (!book) return { status: "error", error: "unavailable" };
    const result = await submitReview(user.id, book.id, parsed.data.rating, parsed.data.text);
    if (result !== "ok") return { status: "error", error: "unavailable" };
  } catch (error) {
    console.error("[review] submit failed", error);
    return { status: "error", error: "serverError" };
  }
  revalidatePath(`/${lang}/books/${slug}`);
  return { status: "success" };
}
