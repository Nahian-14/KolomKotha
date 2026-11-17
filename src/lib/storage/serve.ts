import "server-only";
import { Types } from "mongoose";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { rateLimit } from "@/lib/rate-limit";
import { Book } from "@/models/book";
import { Entitlement } from "@/models/entitlement";
import { getBookBySlug } from "@/services/books";
import { buildPlaceholderEpub } from "./epub";
import { readFile } from "./files";

const headers = (extra: Record<string, string> = {}) => ({
  "Content-Type": "application/epub+zip",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  ...extra,
});
const deny = (status: number, msg: string) =>
  new Response(msg, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain" } });

/** Serves the full EPUB (owners only) or the free sample (anyone) from the database. */
export async function serveEpub(slug: string, kind: "full" | "sample", request?: Request): Promise<Response> {
  // The full book is only for the in-site reader (which sends this header), not for opening the URL directly.
  if (kind === "full" && request?.headers.get("x-kk-reader") !== "1") return deny(403, "Open the book from your library");
  const book = await getBookBySlug(slug);
  if (!book) return deny(404, "Not found");
  const mode = dataMode();

  if (mode === "sample") {
    // Dev preview only: a generated placeholder; "full" still requires a (fake) signed-in user.
    if (kind === "full" && !(await getCurrentUser())) return deny(401, "Sign in required");
    const buf = await buildPlaceholderEpub(book.title.en || book.slug);
    return new Response(new Uint8Array(buf), { headers: headers() });
  }
  if (mode !== "database") return deny(404, "Not found");

  await connectToDatabase();
  if (!Types.ObjectId.isValid(book.id)) return deny(404, "Not found");
  const doc = await Book.findById(book.id).select("epubPath samplePath hasSample").lean();
  if (!doc) return deny(404, "Not found");

  let path: string;
  if (kind === "sample") {
    if (!doc.hasSample || !doc.samplePath) return deny(404, "No sample");
    path = doc.samplePath;
  } else {
    const user = await getCurrentUser();
    if (!user) return deny(401, "Sign in required");
    const entitled = await Entitlement.exists({ user: user.id, book: book.id, status: "active" });
    if (!entitled) return deny(403, "You do not own this book");
    if (!(await rateLimit(`epub:${user.id}`, 120, 3600))) return deny(429, "Too many requests");
    if (!doc.epubPath) return deny(404, "No file");
    path = doc.epubPath;
  }

  try {
    const file = await readFile(path, "epub");
    if (!file) return deny(404, "File missing");
    return new Response(new Uint8Array(file.data), { headers: headers() });
  } catch (error) {
    console.error("[epub] read failed", error);
    return deny(500, "Storage error");
  }
}
