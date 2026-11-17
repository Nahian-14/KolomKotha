import "server-only";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Article } from "@/models/article";
import { Author } from "@/models/author";
import { Book } from "@/models/book";
import { FileChunk, StoredFile } from "@/models/stored-file";
import { validateEpubBuffer } from "./epub";

export const CHUNK_BYTES = 2 * 1024 * 1024; // stays under hosting body limits (e.g. Vercel 4.5 MB)
export const LIMITS = { image: 3 * 1024 * 1024, epub: 30 * 1024 * 1024 } as const;
export type FileKind = keyof typeof LIMITS;

import { makeRef, parseRef } from "./refs";
export { makeRef, parseRef };

function sniffImage(buf: Buffer): string | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

export async function initUpload(kind: FileKind, filename: string, size: number): Promise<{ id: string; chunkCount: number } | { error: string }> {
  if (!Number.isInteger(size) || size < 1) return { error: "Empty file." };
  if (size > LIMITS[kind]) return { error: `File is too large (max ${LIMITS[kind] / 1024 / 1024} MB).` };
  await connectToDatabase();
  await sweepStale();
  const chunkCount = Math.ceil(size / CHUNK_BYTES);
  const doc = await StoredFile.create({ kind, filename: filename.slice(0, 200), size, chunkCount, contentType: kind === "epub" ? "application/epub+zip" : "" });
  return { id: String(doc._id), chunkCount };
}

export async function putChunk(id: string, n: number, data: Buffer): Promise<string | null> {
  if (!Types.ObjectId.isValid(id)) return "Bad upload id.";
  await connectToDatabase();
  const file = await StoredFile.findOne({ _id: id, status: "uploading" }).lean();
  if (!file) return "Upload not found.";
  if (!Number.isInteger(n) || n < 0 || n >= file.chunkCount) return "Bad chunk number.";
  const expected = n === file.chunkCount - 1 ? file.size - CHUNK_BYTES * (file.chunkCount - 1) : CHUNK_BYTES;
  if (data.length !== expected) return "Chunk has the wrong size.";
  await FileChunk.updateOne({ file: id, n }, { $set: { data } }, { upsert: true });
  return null;
}

/** `.lean()` returns BSON Binary objects rather than Buffers; normalise to a Buffer. */
function toBuffer(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) return value;
  const bin = value as { buffer?: Uint8Array; position?: number };
  if (bin?.buffer) return Buffer.from(bin.buffer.subarray(0, bin.position ?? bin.buffer.length));
  return Buffer.from(value as Uint8Array);
}

async function assemble(id: string): Promise<Buffer | null> {
  const chunks = await FileChunk.find({ file: id }).sort({ n: 1 }).lean();
  const file = await StoredFile.findById(id).select("chunkCount size").lean();
  if (!file || chunks.length !== file.chunkCount || chunks.some((c, i) => c.n !== i)) return null;
  const buf = Buffer.concat(chunks.map((c) => toBuffer(c.data)));
  return buf.length === file.size ? buf : null;
}

/** Re-checks the whole file on the server (type, structure) before it can be used. */
export async function finalizeUpload(id: string): Promise<{ ref: string } | { error: string }> {
  if (!Types.ObjectId.isValid(id)) return { error: "Bad upload id." };
  await connectToDatabase();
  const file = await StoredFile.findOne({ _id: id, status: "uploading" });
  if (!file) return { error: "Upload not found." };
  const fail = async (error: string) => {
    await deleteById(id);
    return { error };
  };
  const buf = await assemble(id);
  if (!buf) return fail("The upload was incomplete. Please try again.");
  if (file.kind === "epub") {
    const check = await validateEpubBuffer(buf);
    if (!check.ok) return fail(`That file is not a valid EPUB (${check.reason}).`);
  } else {
    const type = sniffImage(buf);
    if (!type) return fail("Please upload a JPG, PNG or WebP image.");
    file.contentType = type;
  }
  file.status = "ready";
  await file.save();
  return { ref: makeRef(id) };
}

export async function readFile(ref: string, kind: FileKind): Promise<{ data: Buffer; contentType: string; filename: string } | null> {
  const id = parseRef(ref);
  if (!id) return null;
  await connectToDatabase();
  const file = await StoredFile.findOne({ _id: id, kind, status: "ready" }).lean();
  if (!file) return null;
  const data = await assemble(id);
  return data ? { data, contentType: file.contentType || "application/octet-stream", filename: file.filename ?? "" } : null;
}

export async function fileReady(ref: string, kind: FileKind): Promise<boolean> {
  const id = parseRef(ref);
  if (!id) return false;
  await connectToDatabase();
  return Boolean(await StoredFile.exists({ _id: id, kind, status: "ready" }));
}

async function deleteById(id: string) {
  await Promise.all([FileChunk.deleteMany({ file: id }), StoredFile.deleteOne({ _id: id })]);
}

/** Deletes stored files for refs that are no longer used (ignores non-db values such as URLs). */
export async function releaseFiles(refs: (string | null | undefined)[], keep: (string | null | undefined)[] = []) {
  const kept = new Set(keep.filter(Boolean));
  const ids = [...new Set(refs.filter((r): r is string => Boolean(r) && !kept.has(r!)).map((r) => parseRef(r)).filter((x): x is string => Boolean(x)))];
  if (!ids.length) return;
  await connectToDatabase();
  await Promise.all(ids.map(deleteById));
}

/** Unfinished uploads older than 2 hours, and finished-but-never-used files older than 24 hours. */
async function sweepStale() {
  const [stale, old] = await Promise.all([
    StoredFile.find({ status: "uploading", createdAt: { $lt: new Date(Date.now() - 2 * 3600e3) } }).select("_id").lean(),
    StoredFile.find({ status: "ready", createdAt: { $lt: new Date(Date.now() - 24 * 3600e3) } }).select("_id").lean(),
  ]);
  const staleIds = stale.map((f) => String(f._id));
  if (old.length) {
    const [books, articles, authors] = await Promise.all([
      Book.find().select("coverFront coverBack epubPath samplePath").lean(),
      Article.find().select("cover").lean(),
      Author.find().select("portrait otherWorks.cover").lean(),
    ]);
    const used = new Set<string>();
    for (const b of books) [b.coverFront, b.coverBack, b.epubPath, b.samplePath].forEach((r) => { const i = parseRef(r); if (i) used.add(i); });
    for (const a of articles) { const i = parseRef(a.cover); if (i) used.add(i); }
    for (const a of authors) {
      const i = parseRef(a.portrait);
      if (i) used.add(i);
      for (const w of a.otherWorks ?? []) { const c = parseRef(w.cover); if (c) used.add(c); }
    }
    for (const f of old) if (!used.has(String(f._id))) staleIds.push(String(f._id));
  }
  await Promise.all(staleIds.map(deleteById));
}

export async function storageUsage(): Promise<{ files: number; bytes: number }> {
  await connectToDatabase();
  const rows = await StoredFile.find({ status: "ready" }).select("size").lean();
  return { files: rows.length, bytes: rows.reduce((s, r) => s + r.size, 0) };
}
