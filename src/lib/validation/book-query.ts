import { z } from "zod";
import type { BookListQuery } from "@/types/content";

export const BOOKS_PAGE_SIZE = 12;

const schema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9ঀ-৿-]+$/)
    .optional(),
  language: z.enum(["bn", "en"]).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "popular"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

type RawParams = { [key: string]: string | string[] | undefined };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Parses and sanitises the catalogue's URL parameters. Invalid values fall
 * back to safe defaults instead of throwing, so a hand-edited URL never errors.
 */
export function parseBookQuery(raw: RawParams): BookListQuery {
  const parsed = schema.safeParse({
    q: first(raw.q) || undefined,
    category: first(raw.category) || undefined,
    language: first(raw.language) || undefined,
    sort: first(raw.sort),
    page: first(raw.page),
  });

  // Individual invalid filters are dropped rather than failing the whole query.
  if (!parsed.success) {
    return { sort: "newest", page: 1, pageSize: BOOKS_PAGE_SIZE };
  }
  const { q, category, language, sort, page } = parsed.data;
  return {
    q: q || undefined,
    category,
    language,
    sort,
    page,
    pageSize: BOOKS_PAGE_SIZE,
  };
}

/** Escape user text before putting it in a RegExp (prevents regex injection / ReDoS). */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
