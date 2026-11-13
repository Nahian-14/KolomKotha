"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { assertAdmin } from "@/lib/auth/session";
import { bi, errMsg, flag, isDuplicate, isHttpUrl, text, toMinor, toSlug, type AdminState } from "@/lib/admin/form";
import { connectToDatabase } from "@/lib/db/mongoose";
import { fileReady, parseRef, releaseFiles } from "@/lib/storage/files";
import { Book } from "@/models/book";
import { Entitlement } from "@/models/entitlement";
import { Order } from "@/models/order";
import { SLUG_PATTERN } from "@/models/shared";
import { recordAudit } from "@/services/audit";

const validImage = (v: string) => v === "" || parseRef(v) !== null || isHttpUrl(v);

async function checkEpub(ref: string): Promise<string | null> {
  if (!ref) return null;
  if (!parseRef(ref) || !(await fileReady(ref, "epub"))) return "The EPUB file was not found. Upload it again.";
  return null;
}

export async function saveBookAction(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  const title = bi(fd, "title", 200);
  if (!title.bn && !title.en) return { error: "Enter a title in Bengali or English." };

  const slug = text(fd, "slug", 120).toLowerCase() || toSlug(title.en) || toSlug(title.bn);
  if (!slug || !SLUG_PATTERN.test(slug)) return { error: "The web address (slug) may only contain letters, numbers and hyphens." };

  const price = toMinor(text(fd, "price", 20));
  if (price === null) return { error: "Enter the price in taka, e.g. 250 or 249.50. Use 0 for a free book." };
  const discountRaw = text(fd, "discountPrice", 20);
  const discountPrice = discountRaw ? toMinor(discountRaw) : null;
  if (discountRaw && (discountPrice === null || discountPrice >= price)) return { error: "Offer price must be lower than the regular price." };

  const coverFront = text(fd, "coverFront", 600), coverBack = text(fd, "coverBack", 600);
  if (!validImage(coverFront) || !validImage(coverBack)) return { error: "Cover images must be uploaded files or http(s) links." };

  const epubPath = text(fd, "epubPath", 300), samplePath = text(fd, "samplePath", 300);
  const hasSample = flag(fd, "hasSample");
  if (hasSample && !samplePath) return { error: "Upload a sample EPUB, or untick “Offer a free sample”." };

  const pagesRaw = text(fd, "pages", 6);
  const pages = pagesRaw ? Number(pagesRaw) : null;
  if (pages !== null && (!Number.isInteger(pages) || pages < 1)) return { error: "Pages must be a whole number." };
  const publishedAt = text(fd, "publishedAt", 12);
  const category = text(fd, "category", 40);
  if (category && !Types.ObjectId.isValid(category)) return { error: "Invalid category." };

  const language = text(fd, "language", 4) === "en" ? "en" : "bn";
  const availability = (["available", "coming_soon", "unavailable"] as const).find((a) => a === text(fd, "availability", 20)) ?? "available";
  const status = text(fd, "status", 12) === "published" ? "published" : "draft";

  let savedId = id;
  try {
    await connectToDatabase();
    const existing = id && Types.ObjectId.isValid(id) ? await Book.findById(id) : null;
    if (id && !existing) return { error: "Book not found." };

    const problem = (await checkEpub(epubPath)) ?? (await checkEpub(samplePath));
    if (problem) return { error: problem };

    const before = existing ? [existing.coverFront, existing.coverBack, existing.epubPath, existing.samplePath] : [];
    const doc = existing ?? new Book();
    doc.set({
      slug, title, subtitle: bi(fd, "subtitle", 200), shortDescription: bi(fd, "shortDescription", 400), description: bi(fd, "description", 8000),
      category: category || null, language, coverFront, coverBack, price, discountPrice,
      publishedAt: publishedAt ? new Date(publishedAt) : null, publisher: text(fd, "publisher", 120), pages,
      availability, status, featured: flag(fd, "featured"), hasSample, epubPath, samplePath, isPlaceholder: false,
    });
    await doc.save(); // save() (not updateOne) so the effectivePrice hook runs
    savedId = String(doc._id);
    await releaseFiles(before, [coverFront, coverBack, epubPath, samplePath]);
    await recordAudit(admin, existing ? "book.update" : "book.create", "book", savedId, `${title.en || title.bn} (${status})`);
  } catch (error) {
    if (isDuplicate(error)) return { error: "Another book already uses that web address (slug)." };
    console.error("[admin] save book failed", error);
    return { error: errMsg(error) };
  }

  revalidatePath("/admin/books");
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/books/${savedId}?created=1`);
  return { ok: true, message: "Book saved." };
}

export async function togglePublishAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  if (!Types.ObjectId.isValid(id)) return;
  await connectToDatabase();
  const book = await Book.findById(id);
  if (!book) return;
  book.status = book.status === "published" ? "draft" : "published";
  await book.save();
  await recordAudit(admin, book.status === "published" ? "book.publish" : "book.unpublish", "book", id, book.slug);
  revalidatePath("/admin/books");
  revalidatePath("/", "layout");
}

/** Books with any order or access record are never deleted: unpublish them instead. */
export async function deleteBookAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  if (!Types.ObjectId.isValid(id)) return;
  await connectToDatabase();
  const [orders, ents] = await Promise.all([Order.exists({ book: id }), Entitlement.exists({ book: id })]);
  if (orders || ents) redirect(`/admin/books/${id}?error=has_orders`);
  const book = await Book.findByIdAndDelete(id);
  if (book) await releaseFiles([book.coverFront, book.coverBack, book.epubPath, book.samplePath]);
  if (book) await recordAudit(admin, "book.delete", "book", id, book.slug);
  revalidatePath("/admin/books");
  revalidatePath("/", "layout");
  redirect("/admin/books");
}

