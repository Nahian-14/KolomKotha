import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { OrderStatusValue } from "@/types/commerce";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export const linkBtn = "inline-flex h-10 items-center rounded-lg bg-gold px-5 text-sm font-medium text-bg hover:bg-gold-soft";
export const linkBtnOutline = "inline-flex h-9 items-center rounded-lg border border-line px-4 text-sm hover:border-gold";

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface p-5", className)}>
      {title && <h2 className="mb-4 text-lg">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: string; href?: string }) {
  const inner = (
    <div className="rounded-xl border border-line bg-surface p-5 transition-colors hover:border-gold/60">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 font-heading text-3xl text-gold-soft">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: string }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-surface text-left text-muted">
          <tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-normal">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="p-6 text-center text-sm text-muted">{empty}</p>}
    </div>
  );
}

const tone: Record<string, string> = {
  pending_payment: "border-gold/50 text-gold-soft",
  payment_submitted: "border-[#7fa6d6]/60 text-[#9dbde3]",
  paid: "border-[#7fc29b]/50 text-[#9fd6b5]",
  published: "border-[#7fc29b]/50 text-[#9fd6b5]",
  approved: "border-[#7fc29b]/50 text-[#9fd6b5]",
  active: "border-[#7fc29b]/50 text-[#9fd6b5]",
  new: "border-gold/50 text-gold-soft",
  pending: "border-gold/50 text-gold-soft",
  refunded: "border-[#e58b7b]/50 text-[#e58b7b]",
  rejected: "border-[#e58b7b]/50 text-[#e58b7b]",
  suspended: "border-[#e58b7b]/50 text-[#e58b7b]",
};
const LABELS: Record<OrderStatusValue, string> = {
  pending_payment: "Awaiting payment", payment_submitted: "Verify payment", paid: "Paid", cancelled: "Cancelled", refunded: "Refunded",
};
export function Badge({ value }: { value: string }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs capitalize", tone[value] ?? "border-line text-muted")}>{LABELS[value as OrderStatusValue] ?? value}</span>;
}

export const taka = (minor: number) => `৳${(minor / 100).toLocaleString("en-US", { minimumFractionDigits: minor % 100 ? 2 : 0 })}`;
export const when = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }) : "—");
export const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" }) : "—");
