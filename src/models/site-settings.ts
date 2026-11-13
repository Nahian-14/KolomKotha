import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { bilingual, socialSchema } from "./shared";

/** Single "main" document with editable site-wide settings. */
const siteSettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    contactEmail: { type: String, default: "", trim: true, lowercase: true },
    social: { type: socialSchema, default: () => ({}) },
    heroHeadline: bilingual(),
    heroSubheadline: bilingual(),
    payment: {
      bkashNumber: { type: String, default: "", trim: true },
      nagadNumber: { type: String, default: "", trim: true },
      bankDetails: { type: String, default: "", trim: true, maxlength: 600 },
      instructions: bilingual(),
    },
    /** Max times a reader may download one purchased EPUB. */
    downloadLimit: { type: Number, default: 5, min: 1, max: 100 },
  },
  { timestamps: true },
);

export type SiteSettingsDoc = InferSchemaType<typeof siteSettingsSchema>;

export const SiteSettings: Model<SiteSettingsDoc> =
  (mongoose.models.SiteSettings as Model<SiteSettingsDoc> | undefined) ??
  mongoose.model<SiteSettingsDoc>("SiteSettings", siteSettingsSchema);
