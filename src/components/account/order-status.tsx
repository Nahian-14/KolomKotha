import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils/cn";
import type { OrderStatusValue } from "@/types/commerce";

const tone: Record<OrderStatusValue, string> = {
  pending_payment: "border-gold/50 text-gold-soft",
  payment_submitted: "border-[#7fa6d6]/50 text-[#9dbde3]",
  paid: "border-[#7fc29b]/50 text-[#9fd6b5]",
  cancelled: "border-line text-muted",
  refunded: "border-[#e58b7b]/50 text-[#e58b7b]",
};

export function OrderStatusBadge({ status, dict }: { status: OrderStatusValue; dict: Dictionary }) {
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-full border px-3 py-0.5 text-xs", tone[status])}>
      {dict.orders.statuses[status]}
    </span>
  );
}
