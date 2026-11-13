import { csvCell as cell } from "@/lib/admin/csv";
import { assertAdmin } from "@/lib/auth/session";
import { ordersForCsv } from "@/services/admin";

export const dynamic = "force-dynamic";


export async function GET() {
  try {
    await assertAdmin();
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const rows = await ordersForCsv();
  const head = ["Order", "Placed", "Status", "Customer email", "Customer name", "Book", "Amount (BDT)", "Method", "Transaction ID", "Sender number", "Paid at"];
  const lines = [head.map(cell).join(",")];
  for (const o of rows) {
    lines.push([o.orderNumber, o.createdAt, o.status, o.customer?.email, o.customer?.name, o.bookTitle.en || o.bookTitle.bn, (o.amount / 100).toFixed(2), o.paymentMethod, o.transactionId, o.payerNumber, o.paidAt ?? ""].map(cell).join(","));
  }
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="orders.csv"', "Cache-Control": "no-store" },
  });
}
