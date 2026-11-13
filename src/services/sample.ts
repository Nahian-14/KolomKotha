import "server-only";
import {
  sampleArticles,
  sampleArticleText,
  sampleAuthor,
  sampleBooks,
  sampleBookText,
  sampleCategories,
  sampleSettings,
} from "@/data/sample-content";
import type {
  ArticleDTO,
  AuthorDTO,
  BookDTO,
  CategoryDTO,
  SiteSettingsDTO,
} from "@/types/content";

/** Builds DTOs from the placeholder content (USE_SAMPLE_DATA dev mode only). */

export function sampleCategoryDTOs(): CategoryDTO[] {
  return sampleCategories.map((c) => ({
    id: c.slug,
    slug: c.slug,
    name: c.name,
    description: c.description,
    bookCount: sampleBooks.filter((b) => b.category === c.slug).length,
  }));
}

export function sampleBookDTOs(): BookDTO[] {
  return sampleBooks.map((b) => {
    const cat = sampleCategories.find((c) => c.slug === b.category);
    return {
      id: b.slug,
      slug: b.slug,
      title: b.title,
      subtitle: b.subtitle,
      shortDescription: sampleBookText.shortDescription,
      description: sampleBookText.description,
      category: cat ? { slug: cat.slug, name: cat.name } : null,
      language: b.language,
      coverFront: null,
      coverBack: null,
      price: b.price,
      discountPrice: b.discountPrice,
      effectivePrice: b.discountPrice ?? b.price,
      publishedAt: new Date(b.publishedAt).toISOString(),
      publisher: sampleBookText.publisher,
      pages: b.pages,
      availability: "available",
      featured: b.featured,
      hasSample: b.hasSample,
      hasEpub: true,
      salesCount: b.salesCount,
      ratingAverage: 0,
      ratingCount: 0,
    };
  });
}

export function sampleAuthorDTO(): AuthorDTO {
  return { id: "sample-author", ...sampleAuthor, portrait: null };
}

export function sampleArticleDTOs(): ArticleDTO[] {
  return sampleArticles.map((a) => ({
    id: a.slug,
    slug: a.slug,
    title: a.title,
    excerpt: sampleArticleText.excerpt,
    content: sampleArticleText.content,
    cover: null,
    type: a.type,
    publishedAt: new Date(a.publishedAt).toISOString(),
  }));
}

export function sampleSettingsDTO(): SiteSettingsDTO {
  return { ...sampleSettings };
}
