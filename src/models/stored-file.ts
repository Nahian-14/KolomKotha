import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Files (cover images, EPUBs) live in MongoDB, split into small chunks so that
 * uploads fit hosting request limits and no single document nears 16 MB.
 */
const storedFileSchema = new Schema(
  {
    kind: { type: String, enum: ["image", "epub"], required: true },
    filename: { type: String, default: "", maxlength: 200 },
    contentType: { type: String, default: "" },
    size: { type: Number, required: true, min: 1 },
    chunkCount: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["uploading", "ready"], default: "uploading" },
  },
  { timestamps: true },
);
storedFileSchema.index({ status: 1, createdAt: 1 });

const fileChunkSchema = new Schema({
  file: { type: Schema.Types.ObjectId, ref: "StoredFile", required: true },
  n: { type: Number, required: true, min: 0 },
  data: { type: Buffer, required: true },
});
fileChunkSchema.index({ file: 1, n: 1 }, { unique: true });

export type StoredFileDoc = InferSchemaType<typeof storedFileSchema>;

export const StoredFile: Model<StoredFileDoc> =
  (mongoose.models.StoredFile as Model<StoredFileDoc> | undefined) ?? mongoose.model<StoredFileDoc>("StoredFile", storedFileSchema);

export type FileChunkDoc = InferSchemaType<typeof fileChunkSchema>;

export const FileChunk: Model<FileChunkDoc> =
  (mongoose.models.FileChunk as Model<FileChunkDoc> | undefined) ?? mongoose.model<FileChunkDoc>("FileChunk", fileChunkSchema);
