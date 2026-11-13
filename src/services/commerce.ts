import "server-only";
import { randomInt } from "node:crypto";
import { Types, type HydratedDocument } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { Book } from "@/models/book";
import { Entitlement } from "@/models/entitlement";
import { Order, OPEN_STATUSES, type OrderDoc } from "@/models/order";
import { ReadingProgress } from "@/models/reader-data";
import { SiteSettings } from "@/models/site-settings";
import { User } from "@/models/user";
import type { LibraryItem, OrderDTO, PaymentMethod } from "@/types/commerce";
import { getCategoryMap } from "./categories";
import { toBookDTO } from "./mappers";

export const dbReady = () => dataMode() === "database";
const isId = (v: string) => Types.ObjectId.isValid(v);
const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);

type LeanOrder = OrderDoc & { _id: Types.ObjectId; createdAt: Date };

export function toOrderDTO(o: LeanOrder, customer?: { _id: unknown; name?: string | null; email: string }): OrderDTO {
  return {
    id: String(o._id),
    orderNumber: o.orderNumber,
    bookId: String(o.book),
    bookSlug: o.bookSlug,
    bookTitle: { bn: o.bookTitle?.bn ?? "", en: o.bookTitle?.en ?? "" },
    amount: o.amount,
    currency: o.currency ?? "BDT",
    status: o.status,
    paymentMethod: o.paymentMethod ?? "",
    transactionId: o.transactionId ?? "",
    payerNumber: o.payerNumber ?? "",
    customerNote: o.customerNote ?? "",
    adminNote: o.adminNote ?? "",
    createdAt: iso(o.createdAt) ?? "",
    paymentSubmittedAt: iso(o.paymentSubmittedAt),
    paidAt: iso(o.paidAt),
    customer: customer ? { id: String(customer._id), name: customer.name ?? "", email: customer.email } : undefined,
  };
}

const ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alike characters
function newOrderNumber(): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += ORDER_CODE_ALPHABET[randomInt(ORDER_CODE_ALPHABET.length)];
  return `KK-${code}`;
}

// ---------------------------------------------------------------- access

export async function hasAccess(userId: string, bookId: string): Promise<boolean> {
  if (!dbReady() || !isId(userId) || !isId(bookId)) return false;
  await connectToDatabase();
  return Boolean(await Entitlement.exists({ user: userId, book: bookId, status: "active" }));
}

/** Idempotent: calling it twice never creates a second entitlement (unique index). */
export async function grantEntitlement(
  userId: string | Types.ObjectId,
  bookId: string | Types.ObjectId,
  source: "order" | "free" | "admin_grant",
  orderId: Types.ObjectId | null = null,
): Promise<void> {
  await Entitlement.findOneAndUpdate(
    { user: userId, book: bookId },
    { $set: { status: "active", revokedAt: null, ...(orderId ? { order: orderId } : {}) }, $setOnInsert: { source } },
    { upsert: true },
  );
}

export async function revokeEntitlement(userId: string, bookId: string): Promise<boolean> {
  const res = await Entitlement.updateOne({ user: userId, book: bookId, status: "active" }, { $set: { status: "revoked", revokedAt: new Date() } });
  return res.modifiedCount > 0;
}

// ------------------------------------------------------------- reader side

export type CreateOrderResult =
  | { ok: true; kind: "order" | "existing"; orderNumber: string }
  | { ok: true; kind: "free" }
  | { ok: false; reason: "unavailable" | "not_found" | "already_owned" | "server" };

/** Reader asks to buy a book. The price comes from the database, never from the browser. */
export async function createOrder(userId: string, bookSlug: string): Promise<CreateOrderResult> {
  if (!dbReady() || !isId(userId)) return { ok: false, reason: "unavailable" };
  await connectToDatabase();

  const book = await Book.findOne({ slug: bookSlug, status: "published" });
  if (!book) return { ok: false, reason: "not_found" };
  if (book.availability !== "available" || !book.epubPath) return { ok: false, reason: "unavailable" };

  if (await Entitlement.exists({ user: userId, book: book._id, status: "active" })) return { ok: false, reason: "already_owned" };

  const open = await Order.findOne({ user: userId, book: book._id, isOpen: true }).lean();
  if (open) return { ok: true, kind: "existing", orderNumber: open.orderNumber };

  const amount = book.discountPrice ?? book.price;
  if (amount === 0) {
    await grantEntitlement(userId, book._id, "free");
    return { ok: true, kind: "free" };
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await Order.create({
        orderNumber: newOrderNumber(),
        user: userId,
        book: book._id,
        bookSlug: book.slug,
        bookTitle: { bn: book.title?.bn ?? "", en: book.title?.en ?? "" },
        amount,
        currency: "BDT",
      });
      return { ok: true, kind: "order", orderNumber: order.orderNumber };
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) {
        console.error("[orders] create failed", error);
        return { ok: false, reason: "server" };
      }
      // Duplicate key: either the order code collided (retry) or a double-click made an open order (return it).
      const existing = await Order.findOne({ user: userId, book: book._id, isOpen: true }).lean();
      if (existing) return { ok: true, kind: "existing", orderNumber: existing.orderNumber };
    }
  }
  return { ok: false, reason: "server" };
}

export async function getMyOrder(userId: string, orderNumber: string): Promise<OrderDTO | null> {
  if (!dbReady() || !isId(userId)) return null;
  await connectToDatabase();
  const o = await Order.findOne({ orderNumber, user: userId }).lean();
  return o ? toOrderDTO(o) : null;
}

export async function listMyOrders(userId: string): Promise<OrderDTO[]> {
  if (!dbReady() || !isId(userId)) return [];
  await connectToDatabase();
  return (await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(100).lean()).map((o) => toOrderDTO(o));
}

export type SubmitPaymentInput = { method: PaymentMethod; transactionId: string; payerNumber: string; note: string };

export async function submitPayment(userId: string, orderNumber: string, input: SubmitPaymentInput): Promise<boolean> {
  if (!dbReady() || !isId(userId)) return false;
  await connectToDatabase();
  const order: HydratedDocument<OrderDoc> | null = await Order.findOne({ orderNumber, user: userId, isOpen: true });
  if (!order) return false;
  order.status = "payment_submitted";
  order.paymentMethod = input.method;
  order.transactionId = input.transactionId;
  order.payerNumber = input.payerNumber;
  order.customerNote = input.note;
  order.paymentSubmittedAt = new Date();
  await order.save();
  return true;
}

export async function cancelMyOrder(userId: string, orderNumber: string): Promise<boolean> {
  if (!dbReady() || !isId(userId)) return false;
  await connectToDatabase();
  const res = await Order.updateOne({ orderNumber, user: userId, isOpen: true }, { $set: { status: "cancelled", isOpen: false } });
  return res.modifiedCount > 0;
}

export async function listLibrary(userId: string): Promise<LibraryItem[]> {
  if (!dbReady() || !isId(userId)) return [];
  await connectToDatabase();
  const [ents, categories, settings] = await Promise.all([
    Entitlement.find({ user: userId, status: "active" }).sort({ createdAt: -1 }).lean(),
    getCategoryMap(),
    SiteSettings.findOne({ key: "main" }).select("downloadLimit").lean(),
  ]);
  if (ents.length === 0) return [];
  const bookIds = ents.map((e) => e.book);
  const [books, progress] = await Promise.all([
    Book.find({ _id: { $in: bookIds } }).lean(),
    ReadingProgress.find({ user: userId, book: { $in: bookIds } }).lean(),
  ]);
  const bookById = new Map(books.map((b) => [String(b._id), b]));
  const progressByBook = new Map(progress.map((p) => [String(p.book), p]));
  const limit = settings?.downloadLimit ?? 5;

  return ents.flatMap((e) => {
    const b = bookById.get(String(e.book));
    if (!b) return [];
    const p = progressByBook.get(String(e.book));
    return [
      {
        book: toBookDTO(b, categories),
        grantedAt: iso((e as { createdAt?: Date }).createdAt) ?? "",
        source: e.source,
        progress: Math.round(p?.percentage ?? 0),
        lastReadAt: iso(p?.lastReadAt),
        downloadsLeft: Math.max(0, limit - e.downloadCount),
      },
    ];
  });
}

export async function getRecentlyRead(userId: string, limit = 3): Promise<LibraryItem[]> {
  const all = await listLibrary(userId);
  return all
    .filter((i) => i.lastReadAt)
    .sort((a, b) => +new Date(b.lastReadAt ?? 0) - +new Date(a.lastReadAt ?? 0))
    .slice(0, limit);
}

export async function countMyPurchases(userId: string): Promise<number> {
  if (!dbReady() || !isId(userId)) return 0;
  await connectToDatabase();
  return Entitlement.countDocuments({ user: userId, status: "active" });
}

// ---------------------------------------------------------------- admin side

export type AdminResult = { ok: true } | { ok: false; reason: "not_found" | "invalid_state" };

/**
 * Admin confirms payment. The status change is a single atomic update that only
 * matches an OPEN order, so a double click or two admins can't pay it twice, and
 * the entitlement + sales counter are only touched by the call that won.
 */
export async function markOrderPaid(orderNumber: string, adminNote = ""): Promise<AdminResult> {
  await connectToDatabase();
  const order = await Order.findOneAndUpdate(
    { orderNumber, isOpen: true },
    { $set: { status: "paid", isOpen: false, paidAt: new Date(), ...(adminNote ? { adminNote } : {}) } },
    { returnDocument: "after" },
  );
  if (!order) return (await Order.exists({ orderNumber })) ? { ok: false, reason: "invalid_state" } : { ok: false, reason: "not_found" };
  await grantEntitlement(order.user, order.book, "order", order._id);
  await Book.updateOne({ _id: order.book }, { $inc: { salesCount: 1 } });
  return { ok: true };
}

export async function adminCancelOrder(orderNumber: string, adminNote = ""): Promise<AdminResult> {
  await connectToDatabase();
  const res = await Order.updateOne(
    { orderNumber, isOpen: true },
    { $set: { status: "cancelled", isOpen: false, ...(adminNote ? { adminNote } : {}) } },
  );
  if (res.modifiedCount > 0) return { ok: true };
  return (await Order.exists({ orderNumber })) ? { ok: false, reason: "invalid_state" } : { ok: false, reason: "not_found" };
}

export async function refundOrder(orderNumber: string, adminNote = ""): Promise<AdminResult> {
  await connectToDatabase();
  const order = await Order.findOneAndUpdate(
    { orderNumber, status: "paid" },
    { $set: { status: "refunded", isOpen: false, ...(adminNote ? { adminNote } : {}) } },
    { returnDocument: "after" },
  );
  if (!order) return (await Order.exists({ orderNumber })) ? { ok: false, reason: "invalid_state" } : { ok: false, reason: "not_found" };
  await Entitlement.updateOne({ user: order.user, book: order.book }, { $set: { status: "revoked", revokedAt: new Date() } });
  await Book.updateOne({ _id: order.book, salesCount: { $gt: 0 } }, { $inc: { salesCount: -1 } });
  return { ok: true };
}

export async function adminGrantAccess(userId: string, bookId: string): Promise<AdminResult> {
  if (!isId(userId) || !isId(bookId)) return { ok: false, reason: "not_found" };
  await connectToDatabase();
  if (!(await User.exists({ _id: userId })) || !(await Book.exists({ _id: bookId }))) return { ok: false, reason: "not_found" };
  await grantEntitlement(userId, bookId, "admin_grant");
  return { ok: true };
}

export async function adminRevokeAccess(userId: string, bookId: string): Promise<AdminResult> {
  if (!isId(userId) || !isId(bookId)) return { ok: false, reason: "not_found" };
  await connectToDatabase();
  return (await revokeEntitlement(userId, bookId)) ? { ok: true } : { ok: false, reason: "invalid_state" };
}

export { OPEN_STATUSES };
