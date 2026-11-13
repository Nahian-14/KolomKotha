import { assertAdmin } from "@/lib/auth/session";
import { isSameOrigin } from "@/lib/auth/origin";
import { rateLimit } from "@/lib/rate-limit";
import { CHUNK_BYTES, finalizeUpload, initUpload, putChunk, type FileKind } from "@/lib/storage/files";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Admin-only chunked upload into MongoDB:
 *   POST ?action=init      {kind, filename, size}        -> {id, chunkCount}
 *   POST ?action=chunk&id&n  (raw bytes, <= 2 MB)        -> {ok}
 *   POST ?action=finalize  {id}                          -> {ref}  (server re-validates the whole file)
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "Forbidden" }, 403);
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return json({ error: "Forbidden" }, 403);
  }
  if (!(await rateLimit(`upload:${admin.id}`, 600, 3600))) return json({ error: "Too many uploads. Try again later." }, 429);

  const url = new URL(request.url);
  const action = url.searchParams.get("action");
  try {
    if (action === "init") {
      const body = (await request.json()) as { kind?: string; filename?: string; size?: number };
      if (body.kind !== "image" && body.kind !== "epub") return json({ error: "Bad file type." }, 400);
      const r = await initUpload(body.kind as FileKind, String(body.filename ?? ""), Number(body.size));
      return "error" in r ? json(r, 400) : json({ ...r, chunkBytes: CHUNK_BYTES });
    }
    if (action === "chunk") {
      const data = Buffer.from(await request.arrayBuffer());
      if (data.length > CHUNK_BYTES) return json({ error: "Chunk too large." }, 413);
      const err = await putChunk(String(url.searchParams.get("id")), Number(url.searchParams.get("n")), data);
      return err ? json({ error: err }, 400) : json({ ok: true });
    }
    if (action === "finalize") {
      const body = (await request.json()) as { id?: string };
      const r = await finalizeUpload(String(body.id));
      return "error" in r ? json(r, 400) : json(r);
    }
    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("[upload] failed", error);
    return json({ error: "Upload failed on the server." }, 500);
  }
}
