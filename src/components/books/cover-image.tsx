import { cn } from "@/lib/utils/cn";

/**
 * Book cover. Shows the uploaded image when there is one; otherwise a
 * typographic placeholder so the layout looks right before real covers exist.
 * (A plain <img> is used because cover hosts are only known once storage is
 * configured in Phase 4, when this switches to next/image with remotePatterns.)
 */
export function CoverImage({
  src,
  title,
  eager = false,
  className,
}: {
  src: string | null;
  title: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-[var(--radius)] bg-surface shadow-lg shadow-black/40 ring-1 ring-line",
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={title}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={title}
          className="flex h-full flex-col items-center justify-between bg-gradient-to-b from-[#2d2a26] to-[#1c1b1a] p-5 text-center"
        >
          <span className="h-px w-10 bg-gold/60" />
          <span className="font-literary text-xl leading-snug text-gold-soft sm:text-2xl">
            {title}
          </span>
          <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
        </div>
      )}
    </div>
  );
}
