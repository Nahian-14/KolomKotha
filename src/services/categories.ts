import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { Book } from "@/models/book";
import { Category } from "@/models/category";
import type { Bilingual, CategoryDTO } from "@/types/content";
import { toCategoryDTO } from "./mappers";
import { sampleCategoryDTOs } from "./sample";

/** All categories with the number of published books in each. */
export async function listCategories(): Promise<CategoryDTO[]> {
  const mode = dataMode();
  if (mode === "none") return [];
  if (mode === "sample") return sampleCategoryDTOs();

  await connectToDatabase();
  const [categories, counts] = await Promise.all([
    Category.find().sort({ order: 1, createdAt: 1 }).lean(),
    Book.aggregate<{ _id: unknown; count: number }>([
      { $match: { status: "published" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);
  const countById = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => toCategoryDTO(c, countById.get(String(c._id)) ?? 0));
}

export async function getCategoryBySlug(slug: string): Promise<CategoryDTO | null> {
  const all = await listCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

/** id -> {slug, name} lookup used when turning books into DTOs. */
export async function getCategoryMap(): Promise<
  Map<string, { slug: string; name: Bilingual }>
> {
  const all = await listCategories();
  return new Map(all.map((c) => [c.id, { slug: c.slug, name: c.name }]));
}
