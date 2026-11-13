"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { logout } from "@/lib/firebase/auth-client";

export function LogoutButton({ label, redirectTo, className }: { label: string; redirectTo: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className ?? "inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ivory"}
      onClick={async () => {
        await logout();
        router.push(redirectTo);
        router.refresh();
      }}
    >
      <LogOut size={16} /> {label}
    </button>
  );
}
