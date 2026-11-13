import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { bilingual } from "./shared";

export const ORDER_STATUSES = ["pending_payment", "payment_submitted", "paid", "cancelled", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Statuses where the order is still waiting to be settled. */
export const OPEN_STATUSES: OrderStatus[] = ["pending_payment", "payment_submitted"];

/**
 * A manual order: the reader requests a book, pays by bKash/Nagad/bank by hand,
 * submits the transaction ID, and the admin confirms. Orders keep a snapshot of
 * the title and price so history survives if the book is edited or removed.
 */
const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    bookSlug: { type: String, required: true },
    bookTitle: bilingual(true),
    /** Integer minor units (poisha), fixed when the order is created. */
    amount: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: "Amount must be an integer" } },
    currency: { type: String, default: "BDT" },
    status: { type: String, enum: ORDER_STATUSES, default: "pending_payment" },
    /** Derived from status; lets MongoDB enforce one open order per reader and book. */
    isOpen: { type: Boolean, default: true },
    paymentMethod: { type: String, enum: ["bkash", "nagad", "bank", "other", ""], default: "" },
    transactionId: { type: String, default: "", trim: true, maxlength: 60 },
    payerNumber: { type: String, default: "", trim: true, maxlength: 40 },
    customerNote: { type: String, default: "", trim: true, maxlength: 500 },
    adminNote: { type: String, default: "", trim: true, maxlength: 500 },
    paymentSubmittedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

orderSchema.pre("validate", function () {
  this.isOpen = OPEN_STATUSES.includes(this.status as OrderStatus);
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ book: 1, status: 1 });
// A reader can have only one open order per book.
orderSchema.index({ user: 1, book: 1 }, { unique: true, partialFilterExpression: { isOpen: true } });

export type OrderDoc = InferSchemaType<typeof orderSchema>;
export const Order: Model<OrderDoc> =
  (mongoose.models.Order as Model<OrderDoc> | undefined) ?? mongoose.model<OrderDoc>("Order", orderSchema);
