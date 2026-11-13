import type { Bilingual, BookDTO } from "./content";

export type OrderStatusValue = "pending_payment" | "payment_submitted" | "paid" | "cancelled" | "refunded";
export type PaymentMethod = "bkash" | "nagad" | "bank" | "other";

export type OrderDTO = {
  id: string;
  orderNumber: string;
  bookId: string;
  bookSlug: string;
  bookTitle: Bilingual;
  amount: number;
  currency: string;
  status: OrderStatusValue;
  paymentMethod: PaymentMethod | "";
  transactionId: string;
  payerNumber: string;
  customerNote: string;
  adminNote: string;
  createdAt: string;
  paymentSubmittedAt: string | null;
  paidAt: string | null;
  /** Filled for admin views only. */
  customer?: { id: string; name: string; email: string };
};

export type LibraryItem = {
  book: BookDTO;
  grantedAt: string;
  source: "order" | "free" | "admin_grant";
  progress: number;
  lastReadAt: string | null;
  downloadsLeft: number;
};

export type ReviewDTO = {
  id: string;
  rating: number;
  text: string;
  status: "pending" | "approved" | "rejected";
  authorName: string;
  createdAt: string;
  /** Filled for admin views only. */
  bookTitle?: Bilingual;
  authorEmail?: string;
};

export type BookUserState = {
  owned: boolean;
  openOrderNumber: string | null;
  inWishlist: boolean;
  myReview: ReviewDTO | null;
};

export type BookmarkDTO = { id: string; cfi: string; label: string; percentage: number; createdAt: string };
export type HighlightDTO = { id: string; cfiRange: string; text: string; color: "yellow" | "green" | "blue" | "pink" };
export type ProgressDTO = { cfi: string; chapter: string; percentage: number; lastReadAt: string };
