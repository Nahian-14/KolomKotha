"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/session";
import { bi, errMsg, isDuplicate, isHttpUrl, text, toSlug, type AdminState } from "@/lib/admin/form";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Article } from "@/models/article";
import { Author } from "@/models/author";
import { Book } from "@/models/book";
import { Category } from "@/models/category";
import { SiteSettings } from "@/models/site-settings";
import { SLUG_PATTERN } from "@/models/shared";
import { parseRef, releaseFiles } from "@/lib/storage/files";
import { recordAudit } from "@/services/audit";

const done = () => revalidatePath("/", "layout");
const imageOk = (v: string) => v === "" || parseRef(v) !== null || isHttpUrl(v);
const urlOk = (v: string) => v === "" || isHttpUrl(v);

// ------------------------------------------------------------ categories
export async function saveCategoryAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  const name = bi(fd, "name", 120);
  if (!name.bn && !name.en) return { error: "Enter a name in Bengali or English." };
  const slug = text(fd, "slug", 120).toLowerCase() || toSlug(name.en) || toSlug(name.bn);
  if (!SLUG_PATTERN.test(slug)) return { error: "The web address may only contain letters, numbers and hyphens." };
  const order = Number(text(fd, "order", 6) || 0);
  try {
    await connectToDatabase();
    const doc = id && Types.ObjectId.isValid(id) ? await Category.findById(id) : new Category();
    if (!doc) return { error: "Category not found." };
    doc.set({ slug, name, description: bi(fd, "description", 500), order: Number.isFinite(order) ? order : 0, isPlaceholder: false });
    await doc.save();
    await recordAudit(admin, id ? "category.update" : "category.create", "category", String(doc._id), name.en || name.bn);
  } catch (e) {
    if (isDuplicate(e)) return { error: "Another category already uses that web address." };
    return { error: errMsg(e) };
  }
  revalidatePath("/admin/categories");
  done();
  return { ok: true, message: id ? "Category saved." : "Category added." };
}

export async function deleteCategoryAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  if (!Types.ObjectId.isValid(id)) return;
  await connectToDatabase();
  if (await Book.exists({ category: id })) redirect("/admin/categories?error=in_use");
  await Category.findByIdAndDelete(id);
  await recordAudit(admin, "category.delete", "category", id);
  revalidatePath("/admin/categories");
  done();
  redirect("/admin/categories");
}

// ------------------------------------------------------------ journal
export async function saveArticleAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  const title = bi(fd, "title", 200);
  if (!title.bn && !title.en) return { error: "Enter a title in Bengali or English." };
  const slug = text(fd, "slug", 120).toLowerCase() || toSlug(title.en) || toSlug(title.bn);
  if (!SLUG_PATTERN.test(slug)) return { error: "The web address may only contain letters, numbers and hyphens." };
  const cover = text(fd, "cover", 600);
  if (!imageOk(cover)) return { error: "The cover must be an uploaded file or an http(s) link." };
  const type = (["essay", "interview", "news", "update"] as const).find((t) => t === text(fd, "type", 12)) ?? "essay";
  const status = text(fd, "status", 12) === "published" ? "published" : "draft";
  const date = text(fd, "publishedAt", 12);
  let savedId = id;
  try {
    await connectToDatabase();
    const doc = id && Types.ObjectId.isValid(id) ? await Article.findById(id) : new Article();
    if (!doc) return { error: "Article not found." };
    const oldCover = doc.cover;
    doc.set({
      slug, title, excerpt: bi(fd, "excerpt", 500), content: bi(fd, "content", 50000), cover, type, status,
      publishedAt: date ? new Date(date) : status === "published" ? (doc.publishedAt ?? new Date()) : null, isPlaceholder: false,
    });
    await doc.save();
    savedId = String(doc._id);
    await releaseFiles([oldCover], [cover]);
    await recordAudit(admin, id ? "article.update" : "article.create", "article", savedId, title.en || title.bn);
  } catch (e) {
    if (isDuplicate(e)) return { error: "Another article already uses that web address." };
    return { error: errMsg(e) };
  }
  revalidatePath("/admin/articles");
  done();
  if (!id) redirect(`/admin/articles/${savedId}?created=1`);
  return { ok: true, message: "Article saved." };
}

export async function deleteArticleAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  if (!Types.ObjectId.isValid(id)) return;
  await connectToDatabase();
  const gone = await Article.findByIdAndDelete(id);
  await releaseFiles([gone?.cover]);
  await recordAudit(admin, "article.delete", "article", id);
  revalidatePath("/admin/articles");
  done();
  redirect("/admin/articles");
}

// ------------------------------------------------------------ author profile
const biZ = z.object({ bn: z.string().max(5000).default(""), en: z.string().max(5000).default("") });
const entriesZ = z.array(z.object({ year: z.string().max(60).default(""), title: biZ, description: biZ, url: z.string().max(600).default(""), cover: z.string().max(600).default("") })).max(60);

const AUTHOR_TEXT = ["intro", "bio", "birth", "death", "profession", "languages", "knownFor", "writingJourney", "philosophy"] as const;
const AUTHOR_LISTS = ["education", "career", "achievements", "awards", "timeline", "otherWorks", "interviews"] as const;
const SOCIALS = ["facebook", "instagram", "youtube", "twitter", "linkedin", "website"] as const;

export async function saveAuthorAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await assertAdmin();
  const name = bi(fd, "name", 200);
  if (!name.bn && !name.en) return { error: "Enter the author’s name in Bengali or English." };
  const portrait = text(fd, "portrait", 600);
  if (!imageOk(portrait)) return { error: "The portrait must be an uploaded file or an http(s) link." };

  const data: Record<string, unknown> = { name, portrait, isPlaceholder: false, contactEmail: text(fd, "contactEmail", 254).toLowerCase(), contactPhone: text(fd, "contactPhone", 40) };
  for (const f of AUTHOR_TEXT) data[f] = bi(fd, f, f === "bio" ? 20000 : 3000);
  for (const f of AUTHOR_LISTS) {
    let parsed;
    try {
      parsed = entriesZ.safeParse(JSON.parse(text(fd, f, 200000) || "[]"));
    } catch {
      return { error: `Could not read the “${f}” list. Reload the page and try again.` };
    }
    if (!parsed.success) return { error: `The “${f}” list has an invalid entry.` };
    if (parsed.data.some((e) => !urlOk(e.url))) return { error: `A link in “${f}” must start with http:// or https://.` };
    if (parsed.data.some((e) => !imageOk(e.cover))) return { error: `A cover picture in “${f}” must be an uploaded image or an http(s) link.` };
    data[f] = parsed.data.filter((e) => e.year || e.title.bn || e.title.en || e.description.bn || e.description.en);
  }
  const social: Record<string, string> = {};
  for (const s of SOCIALS) {
    social[s] = text(fd, `social_${s}`, 300);
    if (!urlOk(social[s])) return { error: `The ${s} link must start with http:// or https://.` };
  }
  data.social = social;

  try {
    await connectToDatabase();
    const doc = (await Author.findOne()) ?? new Author();
    const oldFiles = [doc.portrait, ...(doc.otherWorks ?? []).map((w) => w.cover)];
    doc.set(data);
    await doc.save();
    await releaseFiles(oldFiles, [portrait, ...(((data.otherWorks as { cover: string }[]) ?? []).map((w) => w.cover))]);
    await recordAudit(admin, "author.update", "author", String(doc._id));
  } catch (e) {
    return { error: errMsg(e) };
  }
  done();
  return { ok: true, message: "Author profile saved." };
}

// ------------------------------------------------------------ site settings
export async function saveSettingsAction(_p: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await assertAdmin();
  const social: Record<string, string> = {};
  for (const s of SOCIALS) {
    social[s] = text(fd, `social_${s}`, 300);
    if (!urlOk(social[s])) return { error: `The ${s} link must start with http:// or https://.` };
  }
  try {
    await connectToDatabase();
    await SiteSettings.findOneAndUpdate(
      { key: "main" },
      {
        $set: {
          contactEmail: text(fd, "contactEmail", 254).toLowerCase(), social,
          heroHeadline: bi(fd, "heroHeadline", 200), heroSubheadline: bi(fd, "heroSubheadline", 400),
          payment: { bkashNumber: text(fd, "bkashNumber", 40), nagadNumber: text(fd, "nagadNumber", 40), bankDetails: text(fd, "bankDetails", 600), instructions: bi(fd, "instructions", 1500) },
        },
      },
      { upsert: true, runValidators: true },
    );
    await recordAudit(admin, "settings.update", "settings", "main");
  } catch (e) {
    return { error: errMsg(e) };
  }
  done();
  return { ok: true, message: "Settings saved." };
}
