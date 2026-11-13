import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { bilingual, slugField } from "./shared";

const articleSchema = new Schema(
  {
    slug: slugField,
    title: bilingual(true),
    excerpt: bilingual(),
    /**
     * Plain text for now; blank lines separate paragraphs, so it is always
     * rendered safely as text. The admin rich-text editor (Phase 4) will store
     * sanitized HTML here and the renderer will be upgraded together with it.
     */
    content: bilingual(),
    cover: { type: String, default: "" },
    type: {
      type: String,
      enum: ["essay", "interview", "news", "update"],
      default: "essay",
    },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    publishedAt: { type: Date, default: null },
    isPlaceholder: { type: Boolean, default: false },
  },
  { timestamps: true },
);

articleSchema.index({ status: 1, publishedAt: -1 });

export type ArticleDoc = InferSchemaType<typeof articleSchema>;

export const Article: Model<ArticleDoc> =
  (mongoose.models.Article as Model<ArticleDoc> | undefined) ??
  mongoose.model<ArticleDoc>("Article", articleSchema);
