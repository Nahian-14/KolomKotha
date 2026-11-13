"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { assertAdmin } from "@/lib/auth/session";
import { text } from "@/lib/admin/form";
import { connectToDatabase } from "@/lib/db/mongoose";
import { ContactMessage } from "@/models/contact-message";
import { Review } from "@/models/engagement";
import { User } from "@/models/user";
import { recordAudit } from "@/services/audit";
import { adminGrantAccess, adminRevokeAccess } from "@/services/commerce";

const valid = (id: string) => Types.ObjectId.isValid(id);

export async function setCustomerStatusAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40);
  const status = text(fd, "status", 12) === "suspended" ? "suspended" : "active";
  if (!valid(id)) return;
  await connectToDatabase();
  // Only customers: an admin account can never be suspended from here.
  const res = await User.updateOne({ _id: id, role: "customer" }, { $set: { status } });
  if (res.matchedCount) await recordAudit(admin, status === "suspended" ? "customer.suspend" : "customer.restore", "user", id);
  revalidatePath(`/admin/customers/${id}`);
  revalidatePath("/admin/customers");
}

export async function grantAccessAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const userId = text(fd, "userId", 40), bookId = text(fd, "bookId", 40);
  if (!valid(userId) || !valid(bookId)) return;
  const r = await adminGrantAccess(userId, bookId);
  if (r.ok) await recordAudit(admin, "access.grant", "user", userId, `book ${bookId}`);
  revalidatePath(`/admin/customers/${userId}`);
}

export async function revokeAccessAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const userId = text(fd, "userId", 40), bookId = text(fd, "bookId", 40);
  if (!valid(userId) || !valid(bookId)) return;
  const r = await adminRevokeAccess(userId, bookId);
  if (r.ok) await recordAudit(admin, "access.revoke", "user", userId, `book ${bookId}`);
  revalidatePath(`/admin/customers/${userId}`);
}

export async function moderateReviewAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40), op = text(fd, "op", 10);
  if (!valid(id)) return;
  await connectToDatabase();
  if (op === "delete") await Review.deleteOne({ _id: id });
  else if (op === "approve" || op === "reject") await Review.updateOne({ _id: id }, { $set: { status: op === "approve" ? "approved" : "rejected" } });
  else return;
  await recordAudit(admin, `review.${op}`, "review", id);
  revalidatePath("/admin/reviews");
  revalidatePath("/", "layout");
}

export async function messageAction(fd: FormData): Promise<void> {
  const admin = await assertAdmin();
  const id = text(fd, "id", 40), op = text(fd, "op", 10);
  if (!valid(id)) return;
  await connectToDatabase();
  if (op === "delete") await ContactMessage.deleteOne({ _id: id });
  else if (op === "read" || op === "archived" || op === "new") await ContactMessage.updateOne({ _id: id }, { $set: { status: op } });
  else return;
  if (op === "delete") await recordAudit(admin, "message.delete", "message", id);
  revalidatePath("/admin/messages");
}
