import { csvCell as cell } from "@/lib/admin/csv";
import { assertAdmin } from "@/lib/auth/session";
import { adminSubscribers } from "@/services/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await assertAdmin();
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const subs = await adminSubscribers();
  const body = ["Email,Language,Joined,Status", ...subs.map((s) => [s.email, s.locale, s.when, s.status].map(cell).join(","))].join("\r\n");
  return new Response("﻿" + body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="subscribers.csv"', "Cache-Control": "no-store" } });
}
