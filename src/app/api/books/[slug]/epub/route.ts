import { serveEpub } from "@/lib/storage/serve";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: RouteContext<"/api/books/[slug]/epub">) {
  const { slug } = await ctx.params;
  return serveEpub(slug, "full", req);
}
