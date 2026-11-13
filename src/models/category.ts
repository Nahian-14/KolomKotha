import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { bilingual, slugField } from "./shared";

const categorySchema = new Schema(
  {
    slug: slugField,
    name: bilingual(true),
    description: bilingual(),
    order: { type: Number, default: 0 },
    /** True for sample data created by `npm run seed`. Removed by `npm run seed:clear`. */
    isPlaceholder: { type: Boolean, default: false },
  },
  { timestamps: true },
);

categorySchema.index({ order: 1 });

export type CategoryDoc = InferSchemaType<typeof categorySchema>;

export const Category: Model<CategoryDoc> =
  (mongoose.models.Category as Model<CategoryDoc> | undefined) ??
  mongoose.model<CategoryDoc>("Category", categorySchema);
