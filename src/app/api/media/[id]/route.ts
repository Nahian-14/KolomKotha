import { Types } from "mongoose";
import { readFile, makeRef } from "@/lib/storage/files";

export const dynamic = "force-dynamic";

/** Public cover/portrait images. EPUBs are never served from here (kind must be "image"). */
export async function GET(_req: Request, ctx: RouteContext<"/api/media/[id]">) {
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return new Response("Not found", { status: 404 });
  const file = await readFile(makeRef(id), "image");
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable", // ids never change: replacing an image creates a new id
      "X-Content-Type-Options": "nosniff",
    },
  });
}
