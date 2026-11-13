"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { getBookBySlug } from "@/services/books";
import * as reader from "@/services/reader";
import type { BookmarkDTO, HighlightDTO } from "@/types/commerce";

/**
 * Reader persistence. Called from the client reader, so each call re-checks the
 * session and ownership on the server (the service layer does the ownership check).
 */
async function ctx(slug: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  const book = await getBookBySlug(String(slug).slice(0, 120));
  return book ? { userId: user.id, bookId: book.id } : null;
}

const safe = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    console.error("[reader] action failed", error);
    return fallback;
  }
};

export async function saveProgressAction(slug: string, cfi: string, chapter: string, percentage: number): Promise<boolean> {
  const c = await ctx(slug);
  return c ? safe(() => reader.saveProgress(c.userId, c.bookId, String(cfi), String(chapter), Number(percentage)), false) : false;
}

export async function addBookmarkAction(slug: string, cfi: string, label: string, percentage: number): Promise<BookmarkDTO | null> {
  const c = await ctx(slug);
  return c ? safe(() => reader.addBookmark(c.userId, c.bookId, String(cfi), String(label), Number(percentage)), null) : null;
}

export async function removeBookmarkAction(slug: string, id: string): Promise<boolean> {
  const c = await ctx(slug);
  return c ? safe(() => reader.removeBookmark(c.userId, c.bookId, String(id)), false) : false;
}

export async function addHighlightAction(slug: string, cfiRange: string, text: string, color: string): Promise<HighlightDTO | null> {
  const c = await ctx(slug);
  return c ? safe(() => reader.addHighlight(c.userId, c.bookId, String(cfiRange), String(text), String(color)), null) : null;
}

export async function removeHighlightAction(slug: string, id: string): Promise<boolean> {
  const c = await ctx(slug);
  return c ? safe(() => reader.removeHighlight(c.userId, c.bookId, String(id)), false) : false;
}
