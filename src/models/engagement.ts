import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const wishlistSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
  },
  { timestamps: true },
);
wishlistSchema.index({ user: 1, book: 1 }, { unique: true });

const reviewSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: { validator: Number.isInteger, message: "Rating must be 1-5" } },
    text: { type: String, default: "", trim: true, maxlength: 2000 },
    /** Reviews appear publicly only after the admin approves them. */
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true },
);
reviewSchema.index({ user: 1, book: 1 }, { unique: true });
reviewSchema.index({ book: 1, status: 1, createdAt: -1 });
reviewSchema.index({ status: 1, createdAt: -1 });

const downloadLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    ipHash: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
downloadLogSchema.index({ user: 1, createdAt: -1 });
downloadLogSchema.index({ book: 1, createdAt: -1 });

const auditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorEmail: { type: String, default: "" },
    action: { type: String, required: true, maxlength: 80 },
    entity: { type: String, default: "", maxlength: 40 },
    entityId: { type: String, default: "", maxlength: 80 },
    summary: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ createdAt: -1 });

export type WishlistDoc = InferSchemaType<typeof wishlistSchema>;
export type ReviewDoc = InferSchemaType<typeof reviewSchema>;
export type AuditLogDoc = InferSchemaType<typeof auditLogSchema>;

export const Wishlist: Model<WishlistDoc> =
  (mongoose.models.Wishlist as Model<WishlistDoc> | undefined) ?? mongoose.model<WishlistDoc>("Wishlist", wishlistSchema);
export const Review: Model<ReviewDoc> =
  (mongoose.models.Review as Model<ReviewDoc> | undefined) ?? mongoose.model<ReviewDoc>("Review", reviewSchema);
export const DownloadLog =
  (mongoose.models.DownloadLog as Model<InferSchemaType<typeof downloadLogSchema>> | undefined) ??
  mongoose.model("DownloadLog", downloadLogSchema);
export const AuditLog: Model<AuditLogDoc> =
  (mongoose.models.AuditLog as Model<AuditLogDoc> | undefined) ?? mongoose.model<AuditLogDoc>("AuditLog", auditLogSchema);
