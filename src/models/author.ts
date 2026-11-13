import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { bilingual, entrySchema, socialSchema } from "./shared";

/**
 * There is exactly one author on this platform, so this collection holds a
 * single document. Every field is optional: the public page only shows what
 * the administrator has filled in. Nothing is invented.
 */
const authorSchema = new Schema(
  {
    name: bilingual(true),
    portrait: { type: String, default: "" },
    intro: bilingual(),
    bio: bilingual(),
    // Free text so the admin can write partial or approximate dates and places.
    birth: bilingual(),
    death: bilingual(),
    profession: bilingual(),
    languages: bilingual(),
    knownFor: bilingual(),
    writingJourney: bilingual(),
    philosophy: bilingual(),
    education: { type: [entrySchema], default: [] },
    career: { type: [entrySchema], default: [] },
    achievements: { type: [entrySchema], default: [] },
    awards: { type: [entrySchema], default: [] },
    timeline: { type: [entrySchema], default: [] },
    otherWorks: { type: [entrySchema], default: [] },
    interviews: { type: [entrySchema], default: [] },
    social: { type: socialSchema, default: () => ({}) },
    contactEmail: { type: String, default: "", trim: true, lowercase: true },
    contactPhone: { type: String, default: "", trim: true },
    isPlaceholder: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export type AuthorDoc = InferSchemaType<typeof authorSchema>;

export const Author: Model<AuthorDoc> =
  (mongoose.models.Author as Model<AuthorDoc> | undefined) ??
  mongoose.model<AuthorDoc>("Author", authorSchema);
