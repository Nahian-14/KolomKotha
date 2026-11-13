import { cn } from "@/lib/utils/cn";

/**
 * Thin gold rule with a small diamond in the middle. Used under section
 * headings, as in the author-profile reference design.
 */
export function OrnamentDivider({
  className,
  align = "start",
}: {
  className?: string;
  align?: "start" | "center";
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex w-44 items-center gap-2 text-gold",
        align === "center" && "mx-auto",
        className,
      )}
    >
      <span className="h-px flex-1 bg-gold/50" />
      <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
      <span className="h-px flex-1 bg-gold/50" />
    </div>
  );
}
