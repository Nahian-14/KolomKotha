import "server-only";
import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Entitlement } from "@/models/entitlement";
import { Review, Wishlist } from "@/models/engagement";
import { Order } from "@/models/order";
import { User } from "@/models/user";
import type { BookUserState, ReviewDTO } from "@/types/commerce";
import { dbReady } from "./commerce";

const isId = (v: string) => Types.ObjectId.isValid(v);

type LeanReview = {
  _id: Types.ObjectId;
  rating: number;
  text?: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt?: Date;
};

function toReviewDTO(r: LeanReview, authorName: string): ReviewDTO {
  return {
    id: String(r._id),
    rating: r.rating,
    text: r.text ?? "",
    status: r.status,
    authorName,
    createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : "",
  };
}

const firstName = (name?: string | null, email?: string) => (name?.trim().split(/\s+/)[0] || email?.split("@")[0] || "Reader");

export async function getRatingSummary(bookId: string): Promise<{ average: number; count: number }> {
  if (!dbReady() || !isId(bookId)) return { average: 0, count: 0 };
  await connectToDatabase();
  // Plain find + JS maths (a book has few reviews) keeps this portable across MongoDB-compatible servers.
  const rows = await Review.find({ book: bookId, status: "approved" }).select("rating").lean();
  if (rows.length === 0) return { average: 0, count: 0 };
  const total = rows.reduce((sum, r) => sum + r.rating, 0);
  return { average: Math.round((total / rows.length) * 10) / 10, count: rows.length };
}

export async function listApprovedReviews(bookId: string, limit = 20): Promise<ReviewDTO[]> {
  if (!dbReady() || !isId(bookId)) return [];
  await connectToDatabase();
  const reviews = await Review.find({ book: bookId, status: "approved" }).sort({ createdAt: -1 }).limit(limit).lean();
  const users = await User.find({ _id: { $in: reviews.map((r) => r.user) } }).select("name email").lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return reviews.map((r) => {
    const u = byId.get(String(r.user));
    return toReviewDTO(r, firstName(u?.name, u?.email));
  });
}

/** Everything the book page needs to know about the signed-in reader. */
export async function getBookUserState(userId: string, bookId: string): Promise<BookUserState> {
  const empty: BookUserState = { owned: false, openOrderNumber: null, inWishlist: false, myReview: null };
  if (!dbReady() || !isId(userId) || !isId(bookId)) return empty;
  await connectToDatabase();
  const [owned, open, wish, review] = await Promise.all([
    Entitlement.exists({ user: userId, book: bookId, status: "active" }),
    Order.findOne({ user: userId, book: bookId, isOpen: true }).select("orderNumber").lean(),
    Wishlist.exists({ user: userId, book: bookId }),
    Review.findOne({ user: userId, book: bookId }).lean(),
  ]);
  return {
    owned: Boolean(owned),
    openOrderNumber: open?.orderNumber ?? null,
    inWishlist: Boolean(wish),
    myReview: review ? toReviewDTO(review, "") : null,
  };
}

export async function toggleWishlist(userId: string, bookId: string): Promise<boolean | null> {
  if (!dbReady() || !isId(userId) || !isId(bookId)) return null;
  await connectToDatabase();
  const removed = await Wishlist.deleteOne({ user: userId, book: bookId });
  if (removed.deletedCount > 0) return false;
  await Wishlist.updateOne({ user: userId, book: bookId }, { $setOnInsert: { user: userId, book: bookId } }, { upsert: true });
  return true;
}

export async function listWishlistBookIds(userId: string): Promise<string[]> {
  if (!dbReady() || !isId(userId)) return [];
  await connectToDatabase();
  return (await Wishlist.find({ user: userId }).sort({ createdAt: -1 }).lean()).map((w) => String(w.book));
}

/** Only readers who own the book can review it. Edits go back to "pending" for moderation. */
export async function submitReview(userId: string, bookId: string, rating: number, text: string): Promise<"ok" | "not_owner" | "unavailable"> {
  if (!dbReady() || !isId(userId) || !isId(bookId)) return "unavailable";
  await connectToDatabase();
  if (!(await Entitlement.exists({ user: userId, book: bookId, status: "active" }))) return "not_owner";
  await Review.findOneAndUpdate({ user: userId, book: bookId }, { $set: { rating, text, status: "pending" } }, { upsert: true, runValidators: true });
  return "ok";
}
