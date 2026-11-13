import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/** Server-rendered pagination that keeps the other query parameters. */
export function Pagination({
  basePath,
  params,
  page,
  totalPages,
  labels,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  labels: { previous: string; next: string; status: string };
}) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const base = buttonVariants({ variant: "outline", size: "sm" });
  const disabled = "pointer-events-none opacity-40";

  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-4">
      <Link
        href={href(page - 1)}
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
        className={cn(base, page <= 1 && disabled)}
      >
        ← {labels.previous}
      </Link>
      <span className="text-sm text-muted">{labels.status}</span>
      <Link
        href={href(page + 1)}
        aria-disabled={page >= totalPages}
        tabIndex={page >= totalPages ? -1 : undefined}
        className={cn(base, page >= totalPages && disabled)}
      >
        {labels.next} →
      </Link>
    </nav>
  );
}
