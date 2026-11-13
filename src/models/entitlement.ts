import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * The right to read/download a book. Kept separate from orders so access can
 * be granted or revoked without touching payment history, and so one reader
 * can only ever hold ONE entitlement per book (unique index).
 */
const entitlementSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    order: { type: Schema.Types.ObjectId, ref: "Order", default: null },
    source: { type: String, enum: ["order", "free", "admin_grant"], default: "order" },
    status: { type: String, enum: ["active", "revoked"], default: "active" },
    revokedAt: { type: Date, default: null },
    downloadCount: { type: Number, default: 0, min: 0 },
    lastDownloadAt: { type: Date, default: null },
  },
  { timestamps: true },
);

entitlementSchema.index({ user: 1, book: 1 }, { unique: true });
entitlementSchema.index({ user: 1, status: 1, createdAt: -1 });

export type EntitlementDoc = InferSchemaType<typeof entitlementSchema>;
export const Entitlement: Model<EntitlementDoc> =
  (mongoose.models.Entitlement as Model<EntitlementDoc> | undefined) ??
  mongoose.model<EntitlementDoc>("Entitlement", entitlementSchema);
