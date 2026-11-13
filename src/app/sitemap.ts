import type { MetadataRoute } from "next";
import { locales, siteConfig } from "@/config/site";
import { listArticles } from "@/services/articles";
import { listPublishedBookSlugs } from "@/services/books";
import { listCategories } from "@/services/categories";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const entries: MetadataRoute.Sitemap = [];
  const add = (path: string, lastModified?: string | null) => {
    for (const lang of locales) {
      entries.push({
        url: `${base}/${lang}${path}`,
        lastModified: lastModified ? new Date(lastModified) : undefined,
        alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`])) },
      });
    }
  };

  for (const p of ["", "/books", "/author", "/categories", "/journal", "/contact"]) add(p);

  try {
    const [books, categories, articles] = await Promise.all([
      listPublishedBookSlugs(),
      listCategories(),
      listArticles({ limit: 500 }),
    ]);
    books.forEach((b) => add(`/books/${b.slug}`, b.updatedAt));
    categories.forEach((c) => add(`/categories/${c.slug}`));
    articles.forEach((a) => add(`/journal/${a.slug}`, a.publishedAt));
  } catch (error) {
    // A database hiccup must not break the sitemap's static part.
    console.error("[sitemap] dynamic entries skipped", error);
  }
  return entries;
}
