import { cn } from "@/lib/utils/cn";

export function EmptyState({
  title,
  hint,
  className,
}: {
  title: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius)] border border-dashed border-line bg-surface/40 px-6 py-14 text-center",
        className,
      )}
    >
      <p className="font-heading text-lg text-ivory">{title}</p>
      {hint && <p className="mx-auto mt-2 max-w-md text-sm text-muted">{hint}</p>}
    </div>
  );
}
