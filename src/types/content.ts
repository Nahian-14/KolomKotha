import type { Locale } from "@/config/site";

/** A text field stored in both languages as separate database fields. */
export type Bilingual = { bn: string; en: string };

/** Pick the text for a language, falling back to the other one if empty. */
export function t(text: Bilingual | undefined | null, lang: Locale): string {
  if (!text) return "";
  const other: Locale = lang === "bn" ? "en" : "bn";
  return text[lang]?.trim() || text[other]?.trim() || "";
}

export type CategoryDTO = {
  id: string;
  slug: string;
  name: Bilingual;
  description: Bilingual;
  bookCount: number;
};

export type BookAvailability = "available" | "coming_soon" | "unavailable";

export type BookDTO = {
  id: string;
  slug: string;
  title: Bilingual;
  subtitle: Bilingual;
  shortDescription: Bilingual;
  description: Bilingual;
  category: { slug: string; name: Bilingual } | null;
  /** The language the book itself is written in (never translated). */
  language: Locale;
  coverFront: string | null;
  coverBack: string | null;
  /** Prices are integer minor units (poisha). 24900 = ৳249. */
  price: number;
  discountPrice: number | null;
  effectivePrice: number;
  publishedAt: string | null;
  publisher: string | null;
  pages: number | null;
  availability: BookAvailability;
  featured: boolean;
  hasSample: boolean;
  /** A full EPUB has been uploaded (the file itself is never exposed). */
  hasEpub: boolean;
  salesCount: number;
  ratingAverage: number;
  ratingCount: number;
};

/** One line item in a profile list: education, career, award, timeline... */
export type EntryDTO = {
  year: string;
  title: Bilingual;
  description: Bilingual;
  url: string;
  cover: string | null;
};

export type SocialLinks = {
  facebook: string;
  instagram: string;
  youtube: string;
  twitter: string;
  linkedin: string;
  website: string;
};

export type AuthorDTO = {
  id: string;
  name: Bilingual;
  portrait: string | null;
  intro: Bilingual;
  bio: Bilingual;
  birth: Bilingual;
  death: Bilingual;
  profession: Bilingual;
  languages: Bilingual;
  knownFor: Bilingual;
  writingJourney: Bilingual;
  philosophy: Bilingual;
  education: EntryDTO[];
  career: EntryDTO[];
  achievements: EntryDTO[];
  awards: EntryDTO[];
  timeline: EntryDTO[];
  otherWorks: EntryDTO[];
  interviews: EntryDTO[];
  social: SocialLinks;
  contactEmail: string;
  contactPhone: string;
};

export type ArticleType = "essay" | "interview" | "news" | "update";

export type ArticleDTO = {
  id: string;
  slug: string;
  title: Bilingual;
  excerpt: Bilingual;
  /** Plain text; blank lines separate paragraphs. */
  content: Bilingual;
  cover: string | null;
  type: ArticleType;
  publishedAt: string | null;
};

export type SiteSettingsDTO = {
  contactEmail: string;
  social: SocialLinks;
  heroHeadline: Bilingual;
  heroSubheadline: Bilingual;
  payment: {
    bkashNumber: string;
    nagadNumber: string;
    bankDetails: string;
    instructions: Bilingual;
  };
  downloadLimit: number;
};

export type BookSort = "newest" | "price_asc" | "price_desc" | "popular";

export type BookListQuery = {
  q?: string;
  category?: string;
  language?: Locale;
  sort: BookSort;
  page: number;
  pageSize: number;
};

export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
