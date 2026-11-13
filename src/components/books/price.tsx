import type { Locale } from "@/config/site";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils/cn";
import type { BookDTO } from "@/types/content";

export function discountPercent(book: Pick<BookDTO, "price" | "discountPrice">): number {
  if (!book.discountPrice || book.discountPrice >= book.price) return 0;
  return Math.round((1 - book.discountPrice / book.price) * 100);
}

export function Price({
  book,
  lang,
  size = "md",
}: {
  book: Pick<BookDTO, "price" | "discountPrice" | "effectivePrice">;
  lang: Locale;
  size?: "md" | "lg";
}) {
  const hasDiscount = book.effectivePrice < book.price;
  return (
    <p className="flex items-baseline gap-2">
      <span className={cn("font-medium text-gold-soft", size === "lg" ? "text-2xl" : "text-base")}>
        {formatCurrency(book.effectivePrice, lang)}
      </span>
      {hasDiscount && (
        <s className="text-sm text-muted">{formatCurrency(book.price, lang)}</s>
      )}
    </p>
  );
}
