import "server-only";
import type { QueryFilter } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { escapeRegex } from "@/lib/validation/book-query";
import { Book, type BookDoc } from "@/models/book";
import type { BookDTO, BookListQuery, Paginated } from "@/types/content";
import { getCategoryMap } from "./categories";
import { toBookDTO } from "./mappers";
import { sampleBookDTOs } from "./sample";

const PUBLISHED = { status: "published" } as const;

const emptyPage = (q: BookListQuery): Paginated<BookDTO> => ({
  items: [],
  total: 0,
  page: 1,
  pageSize: q.pageSize,
  totalPages: 1,
});

function sortSample(list: BookDTO[], sort: BookListQuery["sort"]): BookDTO[] {
  const by = {
    newest: (a: BookDTO, b: BookDTO) =>
      +new Date(b.publishedAt ?? 0) - +new Date(a.publishedAt ?? 0),
    price_asc: (a: BookDTO, b: BookDTO) => a.effectivePrice - b.effectivePrice,
    price_desc: (a: BookDTO, b: BookDTO) => b.effectivePrice - a.effectivePrice,
    popular: (a: BookDTO, b: BookDTO) => b.salesCount - a.salesCount,
  }[sort];
  return [...list].sort(by);
}

const SORTS: Record<BookListQuery["sort"], Record<string, 1 | -1>> = {
  newest: { publishedAt: -1, _id: -1 },
  price_asc: { effectivePrice: 1, _id: 1 },
  price_desc: { effectivePrice: -1, _id: -1 },
  popular: { salesCount: -1, _id: -1 },
};

/** Searchable, filterable, sortable, paginated catalogue of published books. */
export async function listBooks(query: BookListQuery): Promise<Paginated<BookDTO>> {
  const mode = dataMode();
  if (mode === "none") return emptyPage(query);

  if (mode === "sample") {
    const needle = query.q?.toLowerCase();
    const filtered = sampleBookDTOs().filter(
      (b) =>
        (!query.category || b.category?.slug === query.category) &&
        (!query.language || b.language === query.language) &&
        (!needle ||
          `${b.title.bn} ${b.title.en} ${b.subtitle.bn} ${b.subtitle.en}`
            .toLowerCase()
            .includes(needle)),
    );
    const sorted = sortSample(filtered, query.sort);
    const totalPages = Math.max(1, Math.ceil(sorted.length / query.pageSize));
    const page = Math.min(query.page, totalPages);
    return {
      items: sorted.slice((page - 1) * query.pageSize, page * query.pageSize),
      total: sorted.length,
      page,
      pageSize: query.pageSize,
      totalPages,
    };
  }

  await connectToDatabase();
  const categories = await getCategoryMap();

  const filter: QueryFilter<BookDoc> = { ...PUBLISHED };
  if (query.language) filter.language = query.language;
  if (query.category) {
    const id = [...categories.entries()].find(([, c]) => c.slug === query.category)?.[0];
    // Unknown category slug: return nothing instead of ignoring the filter.
    if (!id) return emptyPage(query);
    filter.category = id;
  }
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [
      { "title.bn": re },
      { "title.en": re },
      { "subtitle.bn": re },
      { "subtitle.en": re },
    ];
  }

  const total = await Book.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const docs = await Book.find(filter)
    .sort(SORTS[query.sort])
    .skip((page - 1) * query.pageSize)
    .limit(query.pageSize)
    .lean();

  return {
    items: docs.map((d) => toBookDTO(d, categories)),
    total,
    page,
    pageSize: query.pageSize,
    totalPages,
  };
}

async function topBooks(
  sort: BookListQuery["sort"],
  limit: number,
  extra: QueryFilter<BookDoc> = {},
): Promise<BookDTO[]> {
  const mode = dataMode();
  if (mode === "none") return [];
  if (mode === "sample") {
    return sortSample(
      sampleBookDTOs().filter((b) => (extra.featured ? b.featured : true)),
      sort,
    ).slice(0, limit);
  }
  await connectToDatabase();
  const categories = await getCategoryMap();
  const docs = await Book.find({ ...PUBLISHED, ...extra })
    .sort(SORTS[sort])
    .limit(limit)
    .lean();
  return docs.map((d) => toBookDTO(d, categories));
}

export const getRecentBooks = (limit = 4) => topBooks("newest", limit);
export const getPopularBooks = (limit = 4) => topBooks("popular", limit);

/** The book highlighted on the homepage: a featured one, else the newest. */
export async function getFeaturedBook(): Promise<BookDTO | null> {
  const featured = await topBooks("newest", 1, { featured: true });
  if (featured[0]) return featured[0];
  return (await topBooks("newest", 1))[0] ?? null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function getBookBySlug(rawSlug: string): Promise<BookDTO | null> {
  const slug = safeDecode(rawSlug).toLowerCase();
  const mode = dataMode();
  if (mode === "none") return null;
  if (mode === "sample") return sampleBookDTOs().find((b) => b.slug === slug) ?? null;

  await connectToDatabase();
  const doc = await Book.findOne({ ...PUBLISHED, slug }).lean();
  if (!doc) return null;
  return toBookDTO(doc, await getCategoryMap());
}

/** Other published books from the same category, newest first. */
export async function getRelatedBooks(book: BookDTO, limit = 4): Promise<BookDTO[]> {
  if (!book.category) return [];
  const result = await listBooks({
    category: book.category.slug,
    sort: "newest",
    page: 1,
    pageSize: limit + 1,
  });
  return result.items.filter((b) => b.id !== book.id).slice(0, limit);
}

export async function listPublishedBookSlugs(): Promise<
  { slug: string; updatedAt: string | null }[]
> {
  const mode = dataMode();
  if (mode === "none") return [];
  if (mode === "sample") return sampleBookDTOs().map((b) => ({ slug: b.slug, updatedAt: b.publishedAt }));
  await connectToDatabase();
  const docs = await Book.find(PUBLISHED).select("slug updatedAt").lean();
  return docs.map((d) => ({ slug: d.slug, updatedAt: d.updatedAt?.toISOString() ?? null }));
}
