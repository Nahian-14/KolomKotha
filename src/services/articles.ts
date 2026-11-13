import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { Article } from "@/models/article";
import type { ArticleDTO, ArticleType } from "@/types/content";
import { toArticleDTO } from "./mappers";
import { sampleArticleDTOs } from "./sample";

const PUBLISHED = { status: "published" } as const;

export async function listArticles(options: {
  type?: ArticleType;
  limit?: number;
} = {}): Promise<ArticleDTO[]> {
  const { type, limit = 50 } = options;
  const mode = dataMode();
  if (mode === "none") return [];
  if (mode === "sample") {
    return sampleArticleDTOs()
      .filter((a) => !type || a.type === type)
      .sort((a, b) => +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0))
      .slice(0, limit);
  }
  await connectToDatabase();
  const docs = await Article.find({ ...PUBLISHED, ...(type ? { type } : {}) })
    .sort({ publishedAt: -1, _id: -1 })
    .limit(limit)
    .lean();
  return docs.map(toArticleDTO);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function getArticleBySlug(rawSlug: string): Promise<ArticleDTO | null> {
  const slug = safeDecode(rawSlug).toLowerCase();
  const mode = dataMode();
  if (mode === "none") return null;
  if (mode === "sample") return sampleArticleDTOs().find((a) => a.slug === slug) ?? null;
  await connectToDatabase();
  const doc = await Article.findOne({ ...PUBLISHED, slug }).lean();
  return doc ? toArticleDTO(doc) : null;
}
