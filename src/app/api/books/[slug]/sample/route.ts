import { serveEpub } from "@/lib/storage/serve";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/books/[slug]/sample">) {
  const { slug } = await ctx.params;
  return serveEpub(slug, "sample");
}
