import { Schema } from "mongoose";

/**
 * Bilingual text stored as two separate fields: { bn, en }.
 * Never auto-translated; the admin writes both.
 */
export const bilingual = (required = false) => ({
  type: new Schema(
    {
      bn: { type: String, default: "", trim: true },
      en: { type: String, default: "", trim: true },
    },
    { _id: false },
  ),
  required,
  default: () => ({ bn: "", en: "" }),
});

/** Slugs may contain latin letters, digits and Bengali letters, joined by hyphens. */
export const SLUG_PATTERN = /^[a-z0-9ঀ-৿]+(?:-[a-z0-9ঀ-৿]+)*$/;

export const slugField = {
  type: String,
  required: true,
  unique: true,
  trim: true,
  lowercase: true,
  maxlength: 120,
  match: [SLUG_PATTERN, "Invalid slug"] as [RegExp, string],
};

/** One item in a profile list (education, career, awards, timeline...). */
export const entrySchema = new Schema(
  {
    year: { type: String, default: "", trim: true },
    title: bilingual(),
    description: bilingual(),
    url: { type: String, default: "", trim: true },
    /** Optional cover picture (used for "other works"). "db:<id>" or an https URL. */
    cover: { type: String, default: "", trim: true },
  },
  { _id: false },
);

export const socialSchema = new Schema(
  {
    facebook: { type: String, default: "", trim: true },
    instagram: { type: String, default: "", trim: true },
    youtube: { type: String, default: "", trim: true },
    twitter: { type: String, default: "", trim: true },
    linkedin: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
  },
  { _id: false },
);
