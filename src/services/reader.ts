import "server-only";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Bookmark, HIGHLIGHT_COLORS, Highlight, ReadingProgress } from "@/models/reader-data";
import type { BookmarkDTO, HighlightDTO, ProgressDTO } from "@/types/commerce";
import { dbReady, hasAccess } from "./commerce";

const isId = (v: string) => Types.ObjectId.isValid(v);
const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);

export type ReaderData = { progress: ProgressDTO | null; bookmarks: BookmarkDTO[]; highlights: HighlightDTO[] };

export async function getReaderData(userId: string, bookId: string): Promise<ReaderData> {
  if (!dbReady() || !isId(userId) || !isId(bookId)) return { progress: null, bookmarks: [], highlights: [] };
  await connectToDatabase();
  const [p, bms, hls] = await Promise.all([
    ReadingProgress.findOne({ user: userId, book: bookId }).lean(),
    Bookmark.find({ user: userId, book: bookId }).sort({ createdAt: -1 }).limit(200).lean(),
    Highlight.find({ user: userId, book: bookId }).sort({ createdAt: -1 }).limit(500).lean(),
  ]);
  return {
    progress: p ? { cfi: p.cfi, chapter: p.chapter ?? "", percentage: p.percentage, lastReadAt: new Date(p.lastReadAt).toISOString() } : null,
    bookmarks: bms.map((b) => ({ id: String(b._id), cfi: b.cfi, label: b.label ?? "", percentage: b.percentage, createdAt: new Date(b.createdAt as Date).toISOString() })),
    highlights: hls.map((h) => ({ id: String(h._id), cfiRange: h.cfiRange, text: h.text ?? "", color: h.color as HighlightDTO["color"] })),
  };
}

/** Every write re-checks that the user still owns the book. */
async function guard(userId: string, bookId: string) {
  if (!dbReady() || !isId(userId) || !isId(bookId)) return false;
  return hasAccess(userId, bookId);
}

export async function saveProgress(userId: string, bookId: string, cfi: string, chapter: string, percentage: number) {
  if (!(await guard(userId, bookId)) || !cfi) return false;
  await ReadingProgress.findOneAndUpdate(
    { user: userId, book: bookId },
    { $set: { cfi: str(cfi, 2000), chapter: str(chapter, 300), percentage: clamp(percentage), lastReadAt: new Date() } },
    { upsert: true },
  );
  return true;
}

export async function addBookmark(userId: string, bookId: string, cfi: string, label: string, percentage: number): Promise<BookmarkDTO | null> {
  if (!(await guard(userId, bookId)) || !cfi) return null;
  if ((await Bookmark.countDocuments({ user: userId, book: bookId })) >= 200) return null;
  const b = await Bookmark.create({ user: userId, book: bookId, cfi: str(cfi, 2000), label: str(label, 300), percentage: clamp(percentage) });
  return { id: String(b._id), cfi: b.cfi, label: b.label ?? "", percentage: b.percentage, createdAt: new Date(b.createdAt as Date).toISOString() };
}

export async function removeBookmark(userId: string, bookId: string, id: string) {
  if (!isId(id) || !(await guard(userId, bookId))) return false;
  await Bookmark.deleteOne({ _id: id, user: userId, book: bookId });
  return true;
}

export async function addHighlight(userId: string, bookId: string, cfiRange: string, text: string, color: string): Promise<HighlightDTO | null> {
  if (!(await guard(userId, bookId)) || !cfiRange) return null;
  if ((await Highlight.countDocuments({ user: userId, book: bookId })) >= 500) return null;
  const c = (HIGHLIGHT_COLORS as readonly string[]).includes(color) ? (color as HighlightDTO["color"]) : "yellow";
  const h = await Highlight.create({ user: userId, book: bookId, cfiRange: str(cfiRange, 2000), text: str(text, 1000), color: c });
  return { id: String(h._id), cfiRange: h.cfiRange, text: h.text ?? "", color: h.color as HighlightDTO["color"] };
}

export async function removeHighlight(userId: string, bookId: string, id: string) {
  if (!isId(id) || !(await guard(userId, bookId))) return false;
  await Highlight.deleteOne({ _id: id, user: userId, book: bookId });
  return true;
}
