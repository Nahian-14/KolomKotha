import { Types } from "mongoose";
import { getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { readFile } from "@/lib/storage/files";
import { Book } from "@/models/book";
import { Entitlement } from "@/models/entitlement";
import { DownloadLog } from "@/models/engagement";
import { getSiteSettings } from "@/services/author";

export const dynamic = "force-dynamic";

const text = (status: number, msg: string) =>
  new Response(msg, { status, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain" } });

/** Owners only. Counts against the per-book download limit, logs it, then sends the file as an attachment. */
export async function GET(_req: Request, ctx: RouteContext<"/api/books/[slug]/download">) {
  const { slug } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return text(401, "Sign in required");
  if (dataMode() !== "database") return text(404, "Downloads need the database and Firebase Storage to be configured.");

  await connectToDatabase();
  const book = await Book.findOne({ slug: slug.toLowerCase(), status: "published" }).select("epubPath slug title").lean();
  if (!book || !book.epubPath) return text(404, "Not found");
  if (!(await rateLimit(`download:${user.id}`, 30, 3600))) return text(429, "Too many requests");

  const settings = await getSiteSettings();
  const limit = settings.downloadLimit;
  // Atomic: increments only while below the limit, so parallel requests cannot exceed it.
  const ent = await Entitlement.findOneAndUpdate(
    { user: user.id, book: book._id, status: "active", downloadCount: { $lt: limit } },
    { $inc: { downloadCount: 1 }, $set: { lastDownloadAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!ent) {
    const owns = await Entitlement.exists({ user: user.id, book: book._id, status: "active" });
    return owns ? text(403, "Download limit reached. Contact the author for help.") : text(403, "You do not own this book");
  }

  try {
    const file = await readFile(book.epubPath, "epub");
    if (!file) throw new Error("file missing");
    await DownloadLog.create({ user: new Types.ObjectId(user.id), book: book._id, ipHash: hashIp(await getClientIp()) });
    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": "application/epub+zip",
        "Content-Disposition": `attachment; filename="${book.slug.replace(/[^\w.-]+/g, "_")}.epub"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[download] failed", error);
    // Give the attempt back: the reader did not get a file.
    await Entitlement.updateOne({ _id: ent._id }, { $inc: { downloadCount: -1 } });
    return text(500, "Could not prepare the download. Try again later.");
  }
}
