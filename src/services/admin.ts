import "server-only";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Article } from "@/models/article";
import { Book } from "@/models/book";
import { Category } from "@/models/category";
import { ContactMessage } from "@/models/contact-message";
import { AuditLog, Review } from "@/models/engagement";
import { Entitlement } from "@/models/entitlement";
import { Order } from "@/models/order";
import { Subscriber } from "@/models/subscriber";
import { User } from "@/models/user";
import type { OrderDTO } from "@/types/commerce";
import { toOrderDTO } from "./commerce";
import { storageUsage } from "@/lib/storage/files";

const isId = (v: string) => Types.ObjectId.isValid(v);
const iso = (d: unknown) => (d ? new Date(d as Date).toISOString() : "");
const bi = (v: { bn?: string | null; en?: string | null } | null | undefined) => ({ bn: v?.bn ?? "", en: v?.en ?? "" });

/** Orders with their customer attached (one extra query, no N+1). */
async function withCustomers(orders: Parameters<typeof toOrderDTO>[0][]): Promise<OrderDTO[]> {
  const users = await User.find({ _id: { $in: orders.map((o) => o.user) } }).select("name email").lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return orders.map((o) => toOrderDTO(o, byId.get(String(o.user)) ?? undefined));
}

export async function getDashboard() {
  await connectToDatabase();
  const [books, published, customers, unread, byStatus, revenueRow, recent, popular, audit] = await Promise.all([
    Book.countDocuments(),
    Book.countDocuments({ status: "published" }),
    User.countDocuments({ role: "customer" }),
    ContactMessage.countDocuments({ status: "new" }),
    Order.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.aggregate<{ total: number }>([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    Book.find().sort({ salesCount: -1 }).limit(5).select("title slug salesCount").lean(),
    AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);
  const storage = await storageUsage();
  const count = (s: string) => byStatus.find((r) => r._id === s)?.n ?? 0;
  return {
    books, published, customers, unread, storage,
    orders: byStatus.reduce((a, r) => a + r.n, 0),
    awaitingVerification: count("payment_submitted"),
    awaitingPayment: count("pending_payment"),
    paidOrders: count("paid"),
    revenue: revenueRow[0]?.total ?? 0,
    recent: await withCustomers(recent as never),
    popular: popular.map((b) => ({ slug: b.slug, title: bi(b.title), sales: b.salesCount })),
    audit: audit.map((a) => ({ id: String(a._id), when: iso(a.createdAt), who: a.actorEmail ?? "", action: a.action, summary: a.summary ?? "" })),
  };
}

export async function adminBooks() {
  await connectToDatabase();
  const docs = await Book.find().sort({ createdAt: -1 }).lean();
  const cats = new Map((await Category.find().lean()).map((c) => [String(c._id), bi(c.name)]));
  return docs.map((b) => ({
    id: String(b._id), slug: b.slug, title: bi(b.title), status: b.status, price: b.price, discountPrice: b.discountPrice ?? null,
    featured: b.featured, hasEpub: Boolean(b.epubPath), sales: b.salesCount, category: b.category ? cats.get(String(b.category))?.en ?? "" : "",
  }));
}

export async function adminBook(id: string) {
  if (!isId(id)) return null;
  await connectToDatabase();
  const b = await Book.findById(id).lean();
  if (!b) return null;
  return {
    id: String(b._id), slug: b.slug, title: bi(b.title), subtitle: bi(b.subtitle), shortDescription: bi(b.shortDescription), description: bi(b.description),
    category: b.category ? String(b.category) : "", language: b.language, coverFront: b.coverFront ?? "", coverBack: b.coverBack ?? "",
    price: b.price, discountPrice: b.discountPrice ?? null, publishedAt: b.publishedAt ? iso(b.publishedAt).slice(0, 10) : "", publisher: b.publisher ?? "",
    pages: b.pages ?? null, availability: b.availability, status: b.status, featured: b.featured, hasSample: b.hasSample,
    epubPath: b.epubPath ?? "", samplePath: b.samplePath ?? "",
  };
}

export async function adminCategories() {
  await connectToDatabase();
  const [cats, counts] = await Promise.all([Category.find().sort({ order: 1 }).lean(), Book.aggregate<{ _id: unknown; n: number }>([{ $group: { _id: "$category", n: { $sum: 1 } } }])]);
  return cats.map((c) => ({ id: String(c._id), slug: c.slug, name: bi(c.name), description: bi(c.description), order: c.order, books: counts.find((x) => String(x._id) === String(c._id))?.n ?? 0 }));
}

export async function adminArticles() {
  await connectToDatabase();
  return (await Article.find().sort({ createdAt: -1 }).lean()).map((a) => ({ id: String(a._id), slug: a.slug, title: bi(a.title), type: a.type, status: a.status, publishedAt: iso(a.publishedAt) }));
}

export async function adminArticle(id: string) {
  if (!isId(id)) return null;
  await connectToDatabase();
  const a = await Article.findById(id).lean();
  return a ? { id: String(a._id), slug: a.slug, title: bi(a.title), excerpt: bi(a.excerpt), content: bi(a.content), cover: a.cover ?? "", type: a.type, status: a.status, publishedAt: a.publishedAt ? iso(a.publishedAt).slice(0, 10) : "" } : null;
}

export type OrderFilter = { status?: string; q?: string; page?: number };
export async function adminOrders(filter: OrderFilter, pageSize = 25) {
  await connectToDatabase();
  const where: Record<string, unknown> = {};
  if (filter.status && ["pending_payment", "payment_submitted", "paid", "cancelled", "refunded"].includes(filter.status)) where.status = filter.status;
  if (filter.q) {
    const q = filter.q.trim().slice(0, 80);
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const users = await User.find({ $or: [{ email: rx }, { name: rx }] }).select("_id").limit(50).lean();
    where.$or = [{ orderNumber: rx }, { transactionId: rx }, { payerNumber: rx }, { user: { $in: users.map((u) => u._id) } }];
  }
  const page = Math.max(1, filter.page ?? 1);
  const [total, docs] = await Promise.all([
    Order.countDocuments(where),
    Order.find(where).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
  ]);
  return { total, page, pages: Math.max(1, Math.ceil(total / pageSize)), items: await withCustomers(docs as never) };
}

export async function adminOrder(orderNumber: string) {
  await connectToDatabase();
  const o = await Order.findOne({ orderNumber: orderNumber.toUpperCase() }).lean();
  return o ? (await withCustomers([o as never]))[0] : null;
}

export async function ordersForCsv(): Promise<OrderDTO[]> {
  await connectToDatabase();
  return withCustomers((await Order.find().sort({ createdAt: -1 }).limit(5000).lean()) as never);
}

export async function adminCustomers(q?: string) {
  await connectToDatabase();
  const where: Record<string, unknown> = { role: "customer" };
  if (q) {
    const rx = new RegExp(q.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    where.$or = [{ email: rx }, { name: rx }];
  }
  const users = await User.find(where).sort({ createdAt: -1 }).limit(100).lean();
  const counts = await Entitlement.aggregate<{ _id: unknown; n: number }>([{ $match: { user: { $in: users.map((u) => u._id) }, status: "active" } }, { $group: { _id: "$user", n: { $sum: 1 } } }]);
  return users.map((u) => ({ id: String(u._id), name: u.name ?? "", email: u.email, status: u.status, joined: iso(u.createdAt), books: counts.find((c) => String(c._id) === String(u._id))?.n ?? 0 }));
}

export async function adminCustomer(id: string) {
  if (!isId(id)) return null;
  await connectToDatabase();
  const u = await User.findById(id).lean();
  if (!u) return null;
  const [orders, ents, allBooks] = await Promise.all([
    Order.find({ user: id }).sort({ createdAt: -1 }).limit(50).lean(),
    Entitlement.find({ user: id, status: "active" }).lean(),
    Book.find().sort({ title: 1 }).select("title slug").lean(),
  ]);
  const owned = new Set(ents.map((e) => String(e.book)));
  return {
    user: { id: String(u._id), name: u.name ?? "", email: u.email, phone: u.phone ?? "", status: u.status, role: u.role, joined: iso(u.createdAt), lastLogin: iso(u.lastLoginAt) },
    orders: await withCustomers(orders as never),
    owned: allBooks.filter((b) => owned.has(String(b._id))).map((b) => ({ id: String(b._id), title: bi(b.title) })),
    grantable: allBooks.filter((b) => !owned.has(String(b._id))).map((b) => ({ id: String(b._id), title: bi(b.title) })),
  };
}

export async function adminReviews(status: string) {
  await connectToDatabase();
  const where: Record<string, unknown> = ["pending", "approved", "rejected"].includes(status) ? { status } : {};
  const reviews = await Review.find(where).sort({ createdAt: -1 }).limit(100).lean();
  const [users, books] = await Promise.all([
    User.find({ _id: { $in: reviews.map((r) => r.user) } }).select("name email").lean(),
    Book.find({ _id: { $in: reviews.map((r) => r.book) } }).select("title slug").lean(),
  ]);
  return reviews.map((r) => ({
    id: String(r._id), rating: r.rating, text: r.text ?? "", status: r.status, when: iso(r.createdAt),
    user: users.find((u) => String(u._id) === String(r.user))?.email ?? "",
    book: bi(books.find((b) => String(b._id) === String(r.book))?.title),
  }));
}

export async function adminMessages(status: string) {
  await connectToDatabase();
  const where: Record<string, unknown> = ["new", "read", "archived"].includes(status) ? { status } : {};
  return (await ContactMessage.find(where).sort({ createdAt: -1 }).limit(100).lean()).map((m) => ({
    id: String(m._id), name: m.name, email: m.email, subject: m.subject ?? "", message: m.message, status: m.status, when: iso(m.createdAt),
  }));
}

export async function adminSubscribers() {
  await connectToDatabase();
  return (await Subscriber.find().sort({ createdAt: -1 }).limit(5000).lean()).map((s) => ({ email: s.email, locale: s.locale, status: s.status, when: iso(s.createdAt) }));
}

export async function adminAudit() {
  await connectToDatabase();
  return (await AuditLog.find().sort({ createdAt: -1 }).limit(200).lean()).map((a) => ({ id: String(a._id), when: iso(a.createdAt), who: a.actorEmail ?? "", action: a.action, entity: a.entity ?? "", summary: a.summary ?? "" }));
}

/** The stored portrait value (Storage path or URL), not the resolved public URL. */
export async function adminAuthorPortrait(): Promise<string> {
  const { Author } = await import("@/models/author");
  await connectToDatabase();
  return (await Author.findOne().select("portrait").lean())?.portrait ?? "";
}

/** Other works with the stored cover values ("db:<id>"), for the editor. */
export async function adminOtherWorks() {
  const { Author } = await import("@/models/author");
  await connectToDatabase();
  const a = await Author.findOne().select("otherWorks").lean();
  return (a?.otherWorks ?? []).map((e) => ({ year: e.year ?? "", title: bi(e.title), description: bi(e.description), url: e.url ?? "", cover: e.cover ?? "" }));
}
