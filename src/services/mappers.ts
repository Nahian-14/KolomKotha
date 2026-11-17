import type { Types } from "mongoose";
import { parseRef } from "@/lib/storage/refs";
import type { ArticleDoc } from "@/models/article";
import type { AuthorDoc } from "@/models/author";
import type { BookDoc } from "@/models/book";
import type { CategoryDoc } from "@/models/category";
import type { SiteSettingsDoc } from "@/models/site-settings";
import type {
  ArticleDTO,
  AuthorDTO,
  Bilingual,
  BookDTO,
  CategoryDTO,
  EntryDTO,
  SiteSettingsDTO,
  SocialLinks,
} from "@/types/content";

/**
 * Converts raw database documents into plain, serializable objects.
 * Only these DTOs ever reach components, so internal fields (and, later,
 * private storage keys for paid EPUBs) can never leak to the browser.
 */

type WithId<T> = T & { _id: Types.ObjectId };

const bi = (v: { bn?: string | null; en?: string | null } | null | undefined): Bilingual => ({
  bn: v?.bn ?? "",
  en: v?.en ?? "",
});

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);

export function toCategoryDTO(doc: WithId<CategoryDoc>, bookCount = 0): CategoryDTO {
  return {
    id: String(doc._id),
    slug: doc.slug,
    name: bi(doc.name),
    description: bi(doc.description),
    bookCount,
  };
}

/**
 * Image fields hold either an external URL or a reference to a file stored in
 * the database ("db:<id>"), which is served publicly from /api/media/<id>.
 */
export function resolveImage(value: string | null | undefined): string | null {
  if (!value) return null;
  const id = parseRef(value);
  return id ? `/api/media/${id}` : value;
}

export function toBookDTO(
  doc: WithId<BookDoc>,
  categories: Map<string, { slug: string; name: Bilingual }>,
  rating: { average: number; count: number } = { average: 0, count: 0 },
): BookDTO {
  const category = doc.category ? categories.get(String(doc.category)) ?? null : null;
  return {
    id: String(doc._id),
    slug: doc.slug,
    title: bi(doc.title),
    subtitle: bi(doc.subtitle),
    shortDescription: bi(doc.shortDescription),
    description: bi(doc.description),
    category,
    language: doc.language === "en" ? "en" : "bn",
    coverFront: resolveImage(doc.coverFront),
    coverBack: resolveImage(doc.coverBack),
    price: doc.price,
    discountPrice: doc.discountPrice ?? null,
    effectivePrice: doc.effectivePrice || doc.discountPrice || doc.price,
    publishedAt: iso(doc.publishedAt),
    publisher: doc.publisher || null,
    pages: doc.pages ?? null,
    availability: doc.availability,
    featured: doc.featured,
    hasSample: doc.hasSample && Boolean(doc.samplePath),
    hasEpub: Boolean(doc.epubPath),
    salesCount: doc.salesCount,
    ratingAverage: rating.average,
    ratingCount: rating.count,
  };
}

const toEntries = (
  list: { year?: string | null; title?: unknown; description?: unknown; url?: string | null; cover?: string | null }[] | undefined,
): EntryDTO[] =>
  (list ?? []).map((e) => ({
    year: e.year ?? "",
    title: bi(e.title as Bilingual),
    description: bi(e.description as Bilingual),
    url: e.url ?? "",
    cover: resolveImage(e.cover),
  }));

const toSocial = (s: Partial<SocialLinks> | null | undefined): SocialLinks => ({
  facebook: s?.facebook ?? "",
  instagram: s?.instagram ?? "",
  youtube: s?.youtube ?? "",
  twitter: s?.twitter ?? "",
  linkedin: s?.linkedin ?? "",
  website: s?.website ?? "",
});

export function toAuthorDTO(doc: WithId<AuthorDoc>): AuthorDTO {
  return {
    id: String(doc._id),
    name: bi(doc.name),
    portrait: resolveImage(doc.portrait),
    intro: bi(doc.intro),
    bio: bi(doc.bio),
    birth: bi(doc.birth),
    death: bi(doc.death),
    profession: bi(doc.profession),
    languages: bi(doc.languages),
    knownFor: bi(doc.knownFor),
    writingJourney: bi(doc.writingJourney),
    philosophy: bi(doc.philosophy),
    education: toEntries(doc.education),
    career: toEntries(doc.career),
    achievements: toEntries(doc.achievements),
    awards: toEntries(doc.awards),
    timeline: toEntries(doc.timeline),
    otherWorks: toEntries(doc.otherWorks),
    interviews: toEntries(doc.interviews),
    social: toSocial(doc.social),
    contactEmail: doc.contactEmail ?? "",
    contactPhone: doc.contactPhone ?? "",
  };
}

export function toArticleDTO(doc: WithId<ArticleDoc>): ArticleDTO {
  return {
    id: String(doc._id),
    slug: doc.slug,
    title: bi(doc.title),
    excerpt: bi(doc.excerpt),
    content: bi(doc.content),
    cover: resolveImage(doc.cover),
    type: doc.type,
    publishedAt: iso(doc.publishedAt),
  };
}

export function toSettingsDTO(doc: SiteSettingsDoc | null): SiteSettingsDTO {
  return {
    contactEmail: doc?.contactEmail ?? "",
    social: toSocial(doc?.social),
    heroHeadline: bi(doc?.heroHeadline),
    heroSubheadline: bi(doc?.heroSubheadline),
    payment: {
      bkashNumber: doc?.payment?.bkashNumber ?? "",
      nagadNumber: doc?.payment?.nagadNumber ?? "",
      bankDetails: doc?.payment?.bankDetails ?? "",
      instructions: bi(doc?.payment?.instructions),
    },
    downloadLimit: doc?.downloadLimit ?? 5,
  };
}
