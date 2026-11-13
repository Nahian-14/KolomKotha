"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/auth/session";
import { text } from "@/lib/admin/form";
import { recordAudit } from "@/services/audit";
import { adminCancelOrder, markOrderPaid, refundOrder, type AdminResult } from "@/services/commerce";

async function run(fd: FormData, action: string, fn: (n: string, note: string) => Promise<AdminResult>) {
  const admin = await assertAdmin();
  const orderNumber = text(fd, "orderNumber", 20).toUpperCase();
  const note = text(fd, "note", 500);
  let result: AdminResult;
  try {
    result = await fn(orderNumber, note);
  } catch (error) {
    console.error(`[admin] ${action} failed`, error);
    redirect(`/admin/orders/${orderNumber}?error=server`);
  }
  if (result.ok) await recordAudit(admin, action, "order", orderNumber, note);
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderNumber}`);
  revalidatePath("/admin");
  redirect(`/admin/orders/${orderNumber}${result.ok ? "" : `?error=${result.reason}`}`);
}

export const markPaidAction = async (fd: FormData) => run(fd, "order.mark_paid", markOrderPaid);
export const cancelOrderAdminAction = async (fd: FormData) => run(fd, "order.cancel", adminCancelOrder);
export const refundOrderAction = async (fd: FormData) => run(fd, "order.refund", refundOrder);
