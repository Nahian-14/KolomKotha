import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const progressSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    cfi: { type: String, required: true, maxlength: 2000 },
    chapter: { type: String, default: "", maxlength: 300 },
    percentage: { type: Number, default: 0, min: 0, max: 100 },
    lastReadAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
progressSchema.index({ user: 1, book: 1 }, { unique: true });
progressSchema.index({ user: 1, lastReadAt: -1 });

const bookmarkSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    cfi: { type: String, required: true, maxlength: 2000 },
    label: { type: String, default: "", maxlength: 300 },
    percentage: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true },
);
bookmarkSchema.index({ user: 1, book: 1, createdAt: -1 });

export const HIGHLIGHT_COLORS = ["yellow", "green", "blue", "pink"] as const;
const highlightSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: Schema.Types.ObjectId, ref: "Book", required: true },
    cfiRange: { type: String, required: true, maxlength: 2000 },
    text: { type: String, default: "", maxlength: 1000 },
    color: { type: String, enum: HIGHLIGHT_COLORS, default: "yellow" },
  },
  { timestamps: true },
);
highlightSchema.index({ user: 1, book: 1, createdAt: -1 });

export type ProgressDoc = InferSchemaType<typeof progressSchema>;
export type BookmarkDoc = InferSchemaType<typeof bookmarkSchema>;
export type HighlightDoc = InferSchemaType<typeof highlightSchema>;

export const ReadingProgress: Model<ProgressDoc> =
  (mongoose.models.ReadingProgress as Model<ProgressDoc> | undefined) ??
  mongoose.model<ProgressDoc>("ReadingProgress", progressSchema);
export const Bookmark: Model<BookmarkDoc> =
  (mongoose.models.Bookmark as Model<BookmarkDoc> | undefined) ?? mongoose.model<BookmarkDoc>("Bookmark", bookmarkSchema);
export const Highlight: Model<HighlightDoc> =
  (mongoose.models.Highlight as Model<HighlightDoc> | undefined) ?? mongoose.model<HighlightDoc>("Highlight", highlightSchema);
