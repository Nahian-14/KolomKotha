import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { bilingual, slugField } from "./shared";

const bookSchema = new Schema(
  {
    slug: slugField,
    title: bilingual(true),
    subtitle: bilingual(),
    shortDescription: bilingual(),
    description: bilingual(),
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    /** Language the book is written in. Book content is never translated. */
    language: { type: String, enum: ["bn", "en"], default: "bn" },
    coverFront: { type: String, default: "" },
    coverBack: { type: String, default: "" },
    images: { type: [String], default: [] },

    /** Integer minor units (poisha) to avoid floating-point errors. */
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "Price must be an integer" },
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    /** Derived from price/discountPrice on save. Used for sorting by price. */
    effectivePrice: { type: Number, default: 0 },

    publishedAt: { type: Date, default: null },
    publisher: { type: String, default: "", trim: true },
    pages: { type: Number, default: null, min: 1 },

    availability: {
      type: String,
      enum: ["available", "coming_soon", "unavailable"],
      default: "available",
    },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    featured: { type: Boolean, default: false },
    hasSample: { type: Boolean, default: false },
    /**
     * Private Firebase Storage paths. These are NEVER sent to the browser:
     * the DTO mapper drops them, and files are only served after a server-side
     * entitlement check (or, for the sample, the approved-preview route).
     */
    epubPath: { type: String, default: "" },
    samplePath: { type: String, default: "" },
    /** Incremented when a purchase is verified (Phase 6). Drives "popular". */
    salesCount: { type: Number, default: 0, min: 0 },

    isPlaceholder: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Keep effectivePrice in sync. Note: bulk updates (updateOne) skip this hook,
// so the admin dashboard saves through documents (doc.save()).
bookSchema.pre("validate", function () {
  if (this.discountPrice != null) {
    if (!Number.isInteger(this.discountPrice) || this.discountPrice >= this.price) {
      this.invalidate(
        "discountPrice",
        "Discount price must be a whole number lower than the price",
      );
    }
  }
  this.effectivePrice = this.discountPrice ?? this.price;
});

bookSchema.index({ status: 1, publishedAt: -1 });
bookSchema.index({ status: 1, featured: 1 });
bookSchema.index({ status: 1, salesCount: -1 });
bookSchema.index({ status: 1, effectivePrice: 1 });
bookSchema.index({ status: 1, category: 1 });

export type BookDoc = InferSchemaType<typeof bookSchema>;

export const Book: Model<BookDoc> =
  (mongoose.models.Book as Model<BookDoc> | undefined) ??
  mongoose.model<BookDoc>("Book", bookSchema);
