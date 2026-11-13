"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

export function AdminNav({ items }: { items: { href: string; label: string; badge?: number }[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
      {items.map((i) => {
        const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={cn("flex items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm", active ? "bg-gold/15 text-gold-soft" : "text-muted hover:bg-surface hover:text-ivory")}>
            {i.label}
            {i.badge ? <span className="rounded-full bg-gold px-2 text-xs text-bg">{i.badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
