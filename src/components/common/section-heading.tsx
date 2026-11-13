import Link from "next/link";
import { OrnamentDivider } from "@/components/ui/ornament-divider";
import { cn } from "@/lib/utils/cn";

export function SectionHeading({
  title,
  action,
  align = "start",
  as: Tag = "h2",
  className,
}: {
  title: string;
  action?: { href: string; label: string };
  align?: "start" | "center";
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-8 flex items-end justify-between gap-4",
        align === "center" && "flex-col items-center text-center",
        className,
      )}
    >
      <div className={cn(align === "center" && "flex flex-col items-center")}>
        <Tag className="text-2xl sm:text-3xl">{title}</Tag>
        <OrnamentDivider align={align} className="mt-3" />
      </div>
      {action && (
        <Link
          href={action.href}
          className="shrink-0 text-sm text-gold transition-colors hover:text-gold-soft"
        >
          {action.label} →
        </Link>
      )}
    </div>
  );
}
